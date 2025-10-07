import asyncio
import json
import sqlite3

import numpy as np
from config import OPENAI_API_KEY
from database import (
    delete_jobs,
    get_all_match_scores,
    get_latest_cv,
    save_cv,
    save_job,
    update_job_ai_insights,
    update_job_match_score,
)
from database import get_jobs as db_get_jobs
from fastapi import APIRouter, File, HTTPException, UploadFile
from file_processor import extract_text
from loguru import logger
from models import ChatQuery, DeleteJobs, JobDesc
from openai import OpenAI
from vector_store import add_vector, persist_index, search

router = APIRouter()

client = OpenAI(api_key=OPENAI_API_KEY)

# Global variables (consider moving to a better place, like a class or context)
current_cv_embedding = None
current_cv_text = None
match_score_cache = {}
cv_changed = True


# Load latest CV on startup
cv_data = get_latest_cv()
if cv_data:
    current_cv_text = cv_data["text"]
    current_cv_embedding = cv_data["embedding"]
    norm = np.linalg.norm(current_cv_embedding)
    if norm > 0:
        current_cv_embedding = current_cv_embedding / norm
    match_score_cache.update(get_all_match_scores())


async def extract_job_skills(description):
    """Extract skills from job description using GPT."""
    prompt = f"""
You are an AI assistant that extracts structured information from job specification.

Task: Read the following job specification and return ONLY the job title, logistics, job type, salary and technical requirements and skills, structured in JSON.

Rules:
- Extract technical skills. Include any nice to have if mentioned. Ignore soft skills, culture fit, or generic responsibilities.
- Return ONLY JSON, no explanations or additional context.

Output format (example):
```{{
"job_title": "ML Engineer",
"logistics": "Remote/Hybrid/In-office", or "" if not mentioned,
"job_type": "Full-time/Part-time/Contract", or "" if not mentioned,
"salary": "$120,000 - $150,000", or "" if not mentioned,
"must_have": ["Python", "TensorFlow", "SQL", "AWS"] or [] if none,
"nice_to_have": ["Docker", "Kubernetes", "FastAPI"] or [] if none
}}```

Job Specification:
{description}
"""
    response = await asyncio.to_thread(
        client.chat.completions.create,
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
    )
    content = response.choices[0].message.content.strip()

    # Remove markdown code blocks
    if content.startswith("```json"):
        content = content[7:-3].strip()
    elif content.startswith("```"):
        content = content[3:-3].strip()

    return json.loads(content)


async def generate_ai_insights(job_id, skills_json):
    """Generate AI insights for job-CV match."""
    if not current_cv_text:
        return

    prompt = f"""
You are a CV-Job matching assistant. Analyze CV against job descriptions to identify technical skill gaps.
CV: {current_cv_text}
Job Description: {skills_json}

Missing: Exist in Job Specification but missing in CV.
Match: Skills asked in Job Specification that are present in CV.
If less than 30% of required skills match, respond: "NOT MATCHING - Do not apply. Too many missing skills."

Otherwise, use this format:
**Missing Skills:** [comma-separated list]
**Present Skills:** [comma-separated list]
**Match Score:** [percentage between 0-100 based on skill match]
**Suggestions:** [1-2 sentences max]

Be concise. Focus only on technical skills.
"""
    try:
        insights_response = await asyncio.to_thread(
            client.chat.completions.create,
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
        )
        insights = insights_response.choices[0].message.content.strip()

        # Extract match score from insights
        import re

        score_match = re.search(
            r"\*\*Match Score:\*\*\s*`?(\d+(?:\.\d+)?)`?%?", insights
        )
        if score_match:
            score = float(score_match.group(1))
            match_score_cache[job_id] = score
            update_job_match_score(job_id, score)
            logger.info(f"Match score from GPT for job {job_id}: {score:.1f}%")

        update_job_ai_insights(job_id, insights)
        logger.info(f"AI insights generated for job {job_id}")
    except Exception as e:
        logger.error(f"Error generating AI insights for job {job_id}: {e}")


async def regenerate_all_insights_and_scores():
    """Regenerate AI insights and match scores for all jobs when CV changes."""
    if not current_cv_text or current_cv_embedding is None:
        return

    from vector_store import vector_data

    logger.info("Regenerating insights and match scores for all jobs")

    tasks = []
    for job_data in vector_data:
        job_id = job_data["id"]
        skills_json = job_data["metadata"]

        # Schedule parallel tasks
        tasks.append(generate_ai_insights(job_id, skills_json))

    await asyncio.gather(*tasks)
    logger.info("All AI insights regenerated")


async def process_job(job_id, description):
    """Process job: extract skills, generate insights, compute match score."""
    logger.info(f"Starting background processing for job {job_id}")

    # Extract skills and create embedding
    skills_json = await extract_job_skills(description)
    logger.info(f"Skills extracted for job {job_id}: {skills_json}")

    # Create embedding
    emb = await asyncio.to_thread(
        client.embeddings.create,
        model="text-embedding-3-small",
        input=json.dumps(skills_json),
    )
    embedding = np.array(emb.data[0].embedding, dtype="float32")
    norm = np.linalg.norm(embedding)
    if norm > 0:
        embedding = embedding / norm

    # Add to FAISS
    add_vector(embedding, job_id, skills_json)
    persist_index()
    logger.info(f"Embedding added to FAISS for job {job_id}")

    # Generate AI insights (now includes match score)
    await generate_ai_insights(job_id, skills_json)


@router.post("/upload-job")
async def upload_job(job: JobDesc):
    job_id = save_job(job.job_description, job.job_link)
    logger.info(f"Job {job_id} saved to database")

    asyncio.create_task(process_job(job_id, job.job_description))

    return {"status": "saved", "job_id": job_id}


@router.get("/jobs")
async def get_jobs():
    jobs = db_get_jobs()

    if current_cv_embedding is None:
        for job in jobs:
            job["match_score"] = None
        return {"jobs": jobs, "cv_uploaded": False}

    # Load match scores from cache/DB (updated by GPT in insights)
    for job in jobs:
        job["match_score"] = match_score_cache.get(job["id"], None)

    return {"jobs": jobs, "cv_uploaded": True}


@router.post("/delete-jobs")
async def delete_selected_jobs(data: DeleteJobs):
    delete_jobs(data.job_ids)
    # Remove from cache
    for job_id in data.job_ids:
        match_score_cache.pop(job_id, None)
    logger.info(f"Deleted jobs: {data.job_ids}")
    return {"status": "deleted", "deleted_jobs": data.job_ids}


@router.post("/upload-cv")
async def upload_cv(file: UploadFile = File(...)):
    global current_cv_embedding, current_cv_text, cv_changed

    contents = await file.read()
    text = extract_text(contents, file.filename)
    logger.info(f"CV text extracted, length: {len(text)}")

    # Embed CV
    emb = await asyncio.to_thread(
        client.embeddings.create, model="text-embedding-3-small", input=text
    )
    current_cv_embedding = np.array(emb.data[0].embedding, dtype="float32")
    norm = np.linalg.norm(current_cv_embedding)
    if norm > 0:
        current_cv_embedding = current_cv_embedding / norm
    current_cv_text = text
    logger.info("CV embedding created and normalized")

    # Save CV to DB
    save_cv(text, current_cv_embedding)

    # Invalidate cache and trigger regeneration
    cv_changed = True
    match_score_cache.clear()
    logger.info("Match score cache invalidated")

    # Regenerate all insights and scores in background
    asyncio.create_task(regenerate_all_insights_and_scores())

    return {"status": "cv stored", "chars_extracted": len(text)}


@router.post("/chat")
async def chat(query: ChatQuery):
    from vector_store import search

    emb = await asyncio.to_thread(
        client.embeddings.create, model="text-embedding-3-small", input=query.query
    )
    D, I = search(emb.data[0].embedding, k=3)
    if len(I[0]) == 0 or I[0][0] == -1:
        return "Jarvis: No relevant job data found to answer your query."

    # Get relevant job IDs
    retrieved_ids = set(int(job_id) for job_id in I[0] if job_id != -1)

    # Get full job data from DB
    all_jobs = db_get_jobs()
    retrieved_jobs = [job for job in all_jobs if job["id"] in retrieved_ids]

    prompt = f"""
You are Jarvis, a CV-job matching assistant. Your knowledge is strictly limited to the provided job data below.

System Knowledge:
- Match scores are percentages (0-100) indicating how well the user's CV matches job requirements based on skill analysis.
- AI insights provide detailed gap analysis between CV and job requirements.
- Job data includes: job description, required skills (must_have, nice_to_have), match score, and AI insights.

Retrieved Job Data:
{json.dumps(retrieved_jobs, indent=2)}

User Query: {query.query}

Instructions:
- Always identify yourself as Jarvis when asked about your name or identity.
- Answer based ONLY on the retrieved job data above. Do not use external knowledge or assumptions.
- Reference specific match scores, skills, and insights from the data.
- If the query cannot be answered using only this data, say "I don't have enough information from your job data to answer this."
- Be helpful and provide actionable advice for CV tailoring based on the gap analysis but keep it concise.
"""

    def event_stream():
        stream = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "You are Jarvis, a friendly and helpful assistant that helps users understand how their CV matches job descriptions.",
                },
                {"role": "user", "content": prompt},
            ],
            stream=True,
            temperature=0.7,
            max_tokens=512,
        )
        for chunk in stream:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    from fastapi.responses import StreamingResponse

    return StreamingResponse(event_stream(), media_type="text/plain")
