import os
import sqlite3
from datetime import datetime

# DB file path
DB_FILE = os.path.join(os.path.dirname(__file__), "jarvis.db")


def init_db():
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()

    # Drop tables if exist
    cur.execute("DROP TABLE IF EXISTS jobs")
    cur.execute("DROP TABLE IF EXISTS cv")

    # Create jobs table
    cur.execute("""
        CREATE TABLE jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            description TEXT NOT NULL,
            link TEXT,
            uploaded_at TEXT NOT NULL,
            match_score REAL,
            ai_insights TEXT
        )
    """)

    # Create cv table
    cur.execute("""
        CREATE TABLE cv (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            embedding TEXT NOT NULL,
            uploaded_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()
    print("Database initialized cleanly.")


if __name__ == "__main__":
    init_db()
