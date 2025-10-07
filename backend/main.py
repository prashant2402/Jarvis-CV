from config import *
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import router
import sys

app = FastAPI()

# CORS for dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(router)

import os
from pathlib import Path

# Determine if running as PyInstaller bundle
if getattr(sys, 'frozen', False):
    # Running as compiled executable
    app_dir = Path(sys._MEIPASS)
    # Use user's home directory for database
    db_dir = Path.home() / '.jarviscv'
    db_dir.mkdir(exist_ok=True)
    DB_FILE = db_dir / 'jarvis.db'
    INDEX_FILE = db_dir / 'faiss_index.bin'
    META_FILE = db_dir / 'faiss_meta.json'
else:
    # Running as script
    app_dir = Path(__file__).parent
    DB_FILE = app_dir / 'jarvis.db'
    INDEX_FILE = app_dir / 'faiss_index.bin'
    META_FILE = app_dir / 'faiss_meta.json'
