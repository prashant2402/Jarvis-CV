import json
import os

import faiss
import numpy as np
from config import EMBED_DIM, INDEX_FILE, META_FILE

# Initialize FAISS index
if os.path.exists(INDEX_FILE) and os.path.exists(META_FILE):
    index = faiss.read_index(INDEX_FILE)
    with open(META_FILE, "r") as f:
        vector_data = json.load(f)
else:
    index = faiss.IndexIDMap(faiss.IndexFlatL2(EMBED_DIM))
    vector_data = []


def persist_index():
    """Save FAISS index + metadata"""
    faiss.write_index(index, INDEX_FILE)
    with open(META_FILE, "w") as f:
        json.dump(vector_data, f, indent=2)


def add_vector(embedding, job_id, metadata):
    """Add vector to FAISS and store metadata."""
    vector = np.array([embedding], dtype="float32")
    ids = np.array([job_id], dtype="int64")
    index.add_with_ids(vector, ids)

    # Store metadata with job_id for lookup
    vector_data.append({"id": job_id, "metadata": metadata})


def search(query_embedding, k=3):
    """Search for k nearest neighbors."""
    query_vec = np.array([query_embedding], dtype="float32")
    D, I = index.search(query_vec, k)
    return D, I


def get_metadata_by_id(job_id):
    """Retrieve metadata for a specific job_id."""
    for item in vector_data:
        if item["id"] == job_id:
            return item["metadata"]
    return None


def remove_vector(job_id):
    """Remove vector and metadata for a specific job_id."""
    ids_to_remove = np.array([job_id], dtype="int64")
    index.remove_ids(ids_to_remove)

    # Remove from vector_data
    vector_data[:] = [item for item in vector_data if item["id"] != job_id]
