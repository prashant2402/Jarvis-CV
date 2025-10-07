import os

from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Constants
INDEX_FILE = "faiss_index.bin"
META_FILE = "faiss_meta.json"
EMBED_DIM = 1536
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
