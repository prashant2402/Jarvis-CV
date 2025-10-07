import json
import os
import sqlite3
from datetime import datetime

from loguru import logger

DB_FILE = os.path.join(os.path.dirname(__file__), "jarvis.db")


def init_db():
    """Initialize database tables if they don't exist."""
    logger.info(f"DB_FILE: {DB_FILE}")
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()

    # Create jobs table if not exists
    cur.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            description TEXT NOT NULL,
            link TEXT,
            uploaded_at TEXT NOT NULL,
            match_score REAL,
            ai_insights TEXT
        )
    """)
    logger.info("Jobs table initialized")

    # Create cv table if not exists
    cur.execute("""
        CREATE TABLE IF NOT EXISTS cv (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            embedding TEXT NOT NULL,
            uploaded_at TEXT NOT NULL
        )
    """)
    logger.info("CV table initialized")

    conn.commit()
    conn.close()


def save_job(description, link):
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO jobs (description, link, uploaded_at) VALUES (?, ?, ?)",
        (description, link, datetime.now().isoformat()),
    )
    job_id = cur.lastrowid
    conn.commit()
    conn.close()
    return job_id


def get_jobs():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute("SELECT * FROM jobs ORDER BY uploaded_at DESC")
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def update_job_ai_insights(job_id, insights):
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute("UPDATE jobs SET ai_insights = ? WHERE id = ?", (insights, job_id))
    conn.commit()
    conn.close()


def update_job_match_score(job_id, score):
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute("UPDATE jobs SET match_score = ? WHERE id = ?", (score, job_id))
    conn.commit()
    conn.close()


def save_cv(text, embedding):
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    # Delete old CVs, keep only latest
    cur.execute("DELETE FROM cv")
    cur.execute(
        "INSERT INTO cv (text, embedding, uploaded_at) VALUES (?, ?, ?)",
        (text, json.dumps(embedding.tolist()), datetime.now().isoformat()),
    )
    conn.commit()
    conn.close()


def get_latest_cv():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute("SELECT * FROM cv ORDER BY uploaded_at DESC LIMIT 1")
    row = cur.fetchone()
    conn.close()
    if row:
        import numpy as np

        return {
            "text": row["text"],
            "embedding": np.array(json.loads(row["embedding"]), dtype="float32"),
            "uploaded_at": row["uploaded_at"],
        }
    return None


def get_all_match_scores():
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute("SELECT id, match_score FROM jobs WHERE match_score IS NOT NULL")
    rows = cur.fetchall()
    conn.close()
    return {row[0]: row[1] for row in rows}


def delete_job(job_id):
    # Remove from vector store
    from vector_store import remove_vector

    remove_vector(job_id)

    # Delete from DB
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    cur.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()


def delete_jobs(job_ids):
    for job_id in job_ids:
        delete_job(job_id)


# Initialize DB on import (creates tables if needed, preserves data)
init_db()
