from pydantic import BaseModel


class JobDesc(BaseModel):
    job_description: str
    job_link: str | None = None


class ChatQuery(BaseModel):
    query: str


class DeleteJobs(BaseModel):
    job_ids: list[int]
