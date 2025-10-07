# Jarvis CV - AI Career Assistant

AI-powered desktop application for CV optimization and job matching. Upload your CV, paste job descriptions, and get intelligent insights on skill gaps and match scores.

## Features

- **Job Management**: Upload and track multiple job postings
- **CV Analysis**: AI-powered CV parsing and skill extraction
- **Match Scoring**: Automatic compatibility scoring between CV and jobs
- **AI Insights**: Personalized recommendations for each job application
- **Interactive Chat**: Ask Jarvis about your CV and career strategy
- **Offline-First**: Runs completely on your machine

## Tech Stack

**Frontend**
- React + Vite
- Tailwind CSS
- Lucide React (icons)

**Backend**
- FastAPI (Python)
- OpenAI API (GPT-4o-mini)
- FAISS (vector search)
- SQLite (database)

**Desktop**
- Electron
- PyInstaller (backend bundling)

## Prerequisites

- Node.js 18+
- Python 3.10+
- OpenAI API key

## Development Setup

### 1. Clone Repository

```bash
git clone <repo-url>
cd jarvis-cv
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create `.env` file:
```
OPENAI_API_KEY=your_api_key_here
```

Run backend:
```bash
python main.py
# Runs on http://localhost:8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### 4. Development Workflow

- Backend changes: Restart `python main.py`
- Frontend changes: Auto-reloads with Vite
- Database resets: Delete `cv_assistant.db` and restart backend

## Building Desktop App

### 1. Build Frontend

```bash
cd frontend
npm run build
cp -r dist/* ../jarvis-cv-app/frontend/
```

### 2. Build Backend Executable

```bash
cd backend
pyinstaller main.spec
cp dist/jarvis-backend ../jarvis-cv-app/backend/
```

### 3. Prepare Icons

**macOS (.icns):**
```bash
# Convert JPG to PNG with alpha channel
sips -s format png public/jarviscv.jpg --out jarviscv.png

# Create iconset directory
mkdir jarviscv.iconset

# Generate all required sizes
sips -z 16 16 jarviscv.png --out jarviscv.iconset/icon_16x16.png
sips -z 32 32 jarviscv.png --out jarviscv.iconset/icon_16x16@2x.png
sips -z 32 32 jarviscv.png --out jarviscv.iconset/icon_32x32.png
sips -z 64 64 jarviscv.png --out jarviscv.iconset/icon_32x32@2x.png
sips -z 128 128 jarviscv.png --out jarviscv.iconset/icon_128x128.png
sips -z 256 256 jarviscv.png --out jarviscv.iconset/icon_128x128@2x.png
sips -z 256 256 jarviscv.png --out jarviscv.iconset/icon_256x256.png
sips -z 512 512 jarviscv.png --out jarviscv.iconset/icon_256x256@2x.png
sips -z 512 512 jarviscv.png --out jarviscv.iconset/icon_512x512.png
sips -z 1024 1024 jarviscv.png --out jarviscv.iconset/icon_512x512@2x.png

# Convert to .icns
iconutil -c icns jarviscv.iconset

# Move to assets
mv jarviscv.icns jarvis-cv-app/assets/
```

**Windows (.ico):**
- Use online converter: https://convertio.co/png-to-ico/
- Upload `jarviscv.png`
- Save to `jarvis-cv-app/assets/jarvis.ico`

**Linux (.png):**
```bash
sips -z 512 512 jarviscv.png --out jarvis-cv-app/assets/jarvis.png
```

### 4. Build Electron App

```bash
cd jarvis-cv-app
npm install
npm run build
```

Output in `jarvis-cv-app/dist/`:
- **macOS**: `Jarvis CV-1.0.0.dmg`
- **Windows**: `Jarvis CV Setup 1.0.0.exe`
- **Linux**: `Jarvis CV-1.0.0.AppImage`

## Project Structure

```
jarvis-cv/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── routes.py            # API endpoints
│   ├── database.py          # SQLite operations
│   ├── vector_store.py      # FAISS management
│   ├── file_processor.py    # CV parsing
│   ├── config.py            # Configuration
│   ├── models.py            # Pydantic models
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main React component
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Tailwind styles
│   ├── public/              # Static assets
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── jarvis-cv-app/
    ├── main.js              # Electron main process
    ├── preload.js           # Preload script
    ├── package.json         # Electron config
    ├── assets/              # App icons
    ├── frontend/            # Built React app
    └── backend/             # Compiled backend
```

## API Endpoints

- `POST /upload-job` - Upload job description
- `GET /jobs` - List all jobs with match scores
- `POST /upload-cv` - Upload CV file
- `POST /chat` - Chat with Jarvis (streaming)
- `POST /delete-jobs` - Delete selected jobs

## Configuration

**Backend** (`backend/.env`):
```
OPENAI_API_KEY=sk-...
EMBED_DIM=1536
```

**Frontend** (API endpoint):
- Development: `http://localhost:8000`
- Production: Backend runs on `localhost:8000` via Electron

## Troubleshooting

**Backend won't start**
- Check `.env` has valid OpenAI API key
- Ensure port 8000 is available
- Delete `cv_assistant.db` if corrupted

**Frontend build errors**
- Run `npm install` in frontend
- Check `vite.config.js` has `base: './'`
- Ensure all images are in `public/`

**Electron app icon missing**
- Verify icons in `jarvis-cv-app/assets/`
- Check `package.json` icon paths
- Rebuild with `npm run build`

**FAISS index errors**
- Delete `faiss_index.bin` and `vector_meta.json`
- Restart backend to rebuild index

## License

MIT

## Support

For issues or questions, open an issue on GitHub.
