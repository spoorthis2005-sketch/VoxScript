# VoxScript

VoxScript is a real-time multilingual speech-to-text application for English, Hindi, and Hindi-English code-switching. It uses MediaRecorder in the browser, a FastAPI WebSocket pipeline, SQLAlchemy/PostgreSQL, and the open-source Faster-Whisper model.

## Features

- Near-real-time browser microphone recording
- Chunked Whisper transcription with automatic language detection
- Separate partial and finalized text updates
- English, Hindi, and mixed-language support
- PostgreSQL transcription CRUD, search, language filtering, sorting, and pagination
- Real database-backed dashboard statistics
- Copy, clear, save, edit, delete, and TXT download workflows
- Docker Compose setup and Alembic migrations

## Architecture

```text
Browser / React + WebSocket
          |
          v
FastAPI REST + WebSocket API
          |
Faster-Whisper (off the async event loop)
          |
PostgreSQL / SQLAlchemy
```

The backend maintains one Whisper model instance and one transcription executor. Audio chunks are decoded with FFmpeg and submitted to Whisper. The WebSocket merges overlapping chunk transcripts using word suffix/prefix overlap rather than blindly concatenating results.

## Prerequisites

- Windows PowerShell
- Node.js 20+
- Python 3.11 recommended (Python 3.14 is supported by some wheel builds but 3.11 is preferred)
- FFmpeg
- PostgreSQL 16+ or Docker Desktop

## Windows setup without Docker

```powershell
cd C:\Users\Spoorthi\OneDrive\Desktop\voicetotext

# Frontend
cd frontend
npm install
Copy-Item .env.example .env
npm run dev

# In a second terminal, backend
cd C:\Users\Spoorthi\OneDrive\Desktop\voicetotext\backend
py -3.11 -m venv .venv
# If py -3.11 is unavailable, use the selected VS Code Python environment:
# .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Create PostgreSQL database and role:

```powershell
# From a PostgreSQL-enabled terminal
createdb -U postgres voxscript
```

Set `DATABASE_URL` in `backend/.env`, for example:

```env
DATABASE_URL=postgresql+psycopg://voxscriptt:change-me@localhost:5433/voxscript
```

## Docker setup

```powershell
cd C:\Users\Spoorthi\OneDrive\Desktop\voicetotext
Copy-Item .env.example .env
# Replace change-me in .env before starting
docker compose up --build
```

Frontend: https://vox-script-two.vercel.app

Backend: https://voxscript-backend-9xig.onrender.com/

Swagger: https://voxscript-backend-9xig.onrender.com/docs

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL SQLAlchemy URL | local PostgreSQL URL |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `WHISPER_MODEL` | Faster-Whisper model size | `small` |
| `WHISPER_DEVICE` | CPU or GPU device | `cpu` |
| `WHISPER_COMPUTE_TYPE` | Inference precision | `int8` |
| `AUDIO_CHUNK_SECONDS` | Intended frontend chunk duration | `5` |
| `OVERLAP_SECONDS` | Overlap context target | `1` |
| `MAX_CHUNK_BYTES` | Maximum WebSocket audio chunk | `2000000` |

Frontend variables:

```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

For GPU inference use `WHISPER_DEVICE=cuda` and install a compatible NVIDIA CUDA runtime, plus a compatible compute type such as `float16`.

## Database migrations

Apply database schema changes with Alembic before starting the backend:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m alembic upgrade head
```

The Docker backend applies migrations before starting the API.
For a database whose tables were already created by the previous application startup behavior, run `python -m alembic stamp head` once instead of `upgrade head`, but only if its schema matches the existing migration.

## API

- `GET /health`
- `GET /api/stats`
- `GET /api/transcriptions?page=1&page_size=10&search=&language=&sort=newest`
- `GET /api/transcriptions/{id}`
- `POST /api/transcriptions`
- `PUT /api/transcriptions/{id}`
- `DELETE /api/transcriptions/{id}`
- `WS /ws/transcribe`

The WebSocket accepts binary MediaRecorder chunks and JSON `{ "action": "stop" }`. It emits `partial`, `final`, `status`, and `error` JSON messages. Audio is not retained on disk after chunk processing.

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q

cd ..\frontend
npm run build
```

Backend tests cover health, CRUD, validation, pagination, statistics, transcript overlap merging, and WebSocket stop behavior.

## Deployment

### Database

Create a managed PostgreSQL database on Neon or another provider. Copy its SSL-enabled SQLAlchemy URL into `DATABASE_URL` on the backend host.

### Backend

Deploy `backend/` to Render or Railway with:

- Docker build
- Port `8000`
- Health check `/health`
- WebSocket support enabled
- Minimum recommended resources: 4 CPU cores and 4 GB RAM for `small`; 8 GB RAM is safer for concurrent or GPU-free use
- Persistent or adequately fast disk for the Whisper model cache
- Environment variables from `.env.example`

Set production `CORS_ORIGINS` to the exact Vercel URL. Set `WHISPER_MODEL=small`, `WHISPER_DEVICE=cpu`, and `WHISPER_COMPUTE_TYPE=int8` as the initial deployment profile.

### Frontend

Deploy `frontend/` to Vercel. Set `VITE_API_URL` to the public backend HTTPS URL and `VITE_WS_URL` to `wss://` matching the backend host.

Vercel only serves the React application. Faster-Whisper must run on a persistent backend host because it requires substantial memory and native runtime support.

## GitHub

```powershell
cd C:\Users\Spoorthi\OneDrive\Desktop\voicetotext
git init
git add .
git commit -m "Build VoxScript full-stack speech-to-text platform"
git branch -M main
git remote add origin https://github.com/<username>/voxscript.git
git push -u origin main
```

Create a repository first in GitHub, then use its HTTPS or SSH remote URL.

## Known limitations

- Chunked Whisper transcription is a practical near-real-time implementation, not native word-by-word streaming.
- Accuracy is affected by noisy microphones and very short chunks.
- The first startup may download the selected model and require network access.
- Free serverless hosts usually do not have enough memory and disk to reliably run Whisper.
- Browser MediaRecorder support and MIME selection vary by browser.
- Audio retention is disabled; no permanent audio files are stored.
## Live Deployment

VoxScript is deployed and accessible online.

- **Frontend:** https://vox-script-two.vercel.app
- **Backend API:** https://voxscript-backend-9xig.onrender.com
- **API Documentation:** https://voxscript-backend-9xig.onrender.com/docs
- **Database:** Neon PostgreSQL

### Production Services

| Component | Technology | Hosting |
|---|---|---|
| Frontend | React + Vite | Vercel |
| Backend | FastAPI | Render |
| Database | PostgreSQL | Neon |
| Speech processing | Google Gemini | Gemini API |

The frontend communicates with the backend through HTTPS REST APIs and a secure WebSocket connection for live transcription.