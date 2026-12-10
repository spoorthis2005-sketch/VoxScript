# VoxScript

VoxScript is a real-time multilingual speech-to-text application that converts spoken audio into text in English, Hindi, and Hindi-English mixed speech. It uses browser-based MediaRecorder, a React frontend, a FastAPI WebSocket backend, Google Gemini Live for transcription, and SQLAlchemy with PostgreSQL for persistent transcription history.

## Features

- Near-real-time browser microphone recording
- Live speech transcription powered by Google Gemini Live
- English, Hindi, and Hindi-English mixed-language support
- WebSocket-based communication between frontend and backend
- Separate partial and finalized text updates
- PostgreSQL transcription CRUD, search, language filtering, sorting, and pagination
- Real database-backed dashboard statistics
- Copy, clear, save, edit, delete, and TXT download workflows
- Docker Compose setup and Alembic migrations

## Architecture

```text
Browser / React + MediaRecorder
          |
          v
FastAPI REST + WebSocket API
          |
          v
Google Gemini Live API
          |
          v
PostgreSQL / SQLAlchemy
```

The frontend captures microphone audio using MediaRecorder and communicates with the FastAPI backend through WebSockets. The backend manages the transcription pipeline using Google Gemini Live and stores finalized transcription records in PostgreSQL.

## Prerequisites

- Windows PowerShell
- Node.js 20+
- Python 3.11 recommended
- PostgreSQL 16+ or Docker Desktop
- Google Gemini API key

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
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Create a PostgreSQL database and role:

```powershell
createdb -U postgres voxscript
```

Configure the database connection and Gemini API credentials in `backend/.env`, using the variable names from `backend/.env.example`.

Keep API keys private. Never commit `.env` files or expose credentials in the repository.

## Docker setup

```powershell
cd C:\Users\Spoorthi\OneDrive\Desktop\voicetotext
Copy-Item .env.example .env
# Configure the required environment variables before starting
docker compose up --build
```

## Live application

- Frontend: https://vox-script-two.vercel.app
- Backend: https://voxscript-backend-9xig.onrender.com/
- Swagger documentation: https://voxscript-backend-9xig.onrender.com/docs

## Environment variables

Configure backend environment variables using `backend/.env.example`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy database connection URL |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `GEMINI_API_KEY` | Google Gemini API authentication |
| `AUDIO_CHUNK_SECONDS` | Intended frontend audio chunk duration |
| `OVERLAP_SECONDS` | Audio overlap context target |
| `MAX_CHUNK_BYTES` | Maximum WebSocket audio chunk size |

Frontend variables:

```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

For production, configure the frontend API and WebSocket URLs to point to the deployed backend. Use `wss://` for secure production WebSocket connections.

## Database migrations

Apply database schema changes with Alembic before starting the backend:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m alembic upgrade head
```

The Docker backend applies migrations before starting the API.

For an existing database whose schema was created by previous application startup behavior, run `python -m alembic stamp head` only if its schema matches the existing migration.

## API

- `GET /health`
- `GET /api/stats`
- `GET /api/transcriptions?page=1&page_size=10&search=&language=&sort=newest`
- `GET /api/transcriptions/{id}`
- `POST /api/transcriptions`
- `PUT /api/transcriptions/{id}`
- `DELETE /api/transcriptions/{id}`
- `WS /ws/transcribe`

The WebSocket accepts binary MediaRecorder audio chunks and JSON `{ "action": "stop" }`. It emits `partial`, `final`, `status`, and `error` JSON messages.

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q

cd ..\frontend
npm run build
```

Backend tests cover health, CRUD, validation, pagination, statistics, transcript processing, and WebSocket behavior.

## Deployment

### Database

Create a managed PostgreSQL database on Neon or another provider. Configure its SQLAlchemy connection URL in `DATABASE_URL` on the backend host.

### Backend

Deploy the backend to Render or Railway with:

- Docker deployment
- Port `8000`
- Health check `/health`
- WebSocket support enabled
- Environment variables configured securely on the hosting platform
- Production PostgreSQL connection
- Gemini API credentials configured as environment variables

Set production `CORS_ORIGINS` to the exact deployed Vercel frontend URL.

### Frontend

Deploy `frontend/` to Vercel.

Configure:

- `VITE_API_URL` with the public backend HTTPS URL
- `VITE_WS_URL` with the backend secure WebSocket URL (`wss://`)

Vercel serves the React frontend, while the backend handles API requests, WebSocket communication, Gemini Live transcription, and database operations.

## GitHub

```powershell
git add README.md
git commit -m "Update README for Gemini Live transcription"
git push -u origin feature/update-gemini-readme
```

Create a pull request from `feature/update-gemini-readme` into `main`.

## Known limitations

- Transcription quality depends on microphone quality, background noise, and speech clarity.
- Partial transcription results may change before the final result is produced.
- Browser MediaRecorder support and audio MIME types vary by browser.
- Network connectivity and Gemini API availability affect transcription responsiveness.
- Audio retention is disabled; no permanent audio files are stored.