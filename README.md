# TruthLens

TruthLens helps people inspect AI-generated images, check claims against current search results, and assess suspicious website URLs. The solar-inspired Next.js interface presents results with clear limitations; the FastAPI backend keeps provider credentials private.

## Project layout

- `frontend/`: Next.js 15 app (Vercel root directory)
- `backend/`: FastAPI app (`app.main:app`), routes, integrations, and tests
- `backend/PYTHONANYWHERE.md`: native ASGI deployment instructions

## Run locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env  # Windows; on macOS/Linux use: cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

In a second terminal:

```bash
cd frontend
npm ci
copy .env.example .env.local  # Windows; on macOS/Linux use: cp .env.example .env.local
npm run dev
```

Run backend tests with `cd backend && python -m pytest`. Frontend checks: `cd frontend && npm run typecheck && npm run build`.

## Backend configuration

Copy `backend/.env.example` to `backend/.env` for local use. Hosted secrets belong in the host's private environment/configuration and must never be committed.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gen AI SDK credential, backend only |
| `GEMINI_MODEL` | Gemini model (default `gemini-3.8-flash`) |
| `BRAVE_API_KEY` | Optional Brave Search evidence retrieval; when absent, Gemini Google Search grounding is used |
| `SAFE_BROWSING_API_KEY` | Google Safe Browsing URL lookup |
| `FRONTEND_URL` | Exact allowed Vercel production origin |
| `MAX_IMAGE_SIZE_MB` | Upload size limit (default 10) |
| `INFERENCE_PROVIDER` | `hf_api` for remote inference, or `local` if Transformers are installed |
| `HF_API_TOKEN` | Hugging Face Inference Providers credential for `hf_api` |
| `IMAGE_MODEL_ID` | Image classifier, default `Organika/sdxl-detector` |
| `EXTRA_CORS_ORIGINS` | Optional comma-separated additional origins |
| `CORS_ORIGIN_REGEX` | Optional preview-origin regex |
| `APP_ENV` | Set to `production` when hosted |
| `TRUST_PROXY` | Honor forwarded client IP when hosted behind a trusted proxy |

## Deploy

### PythonAnywhere API

Use PythonAnywhere's native ASGI beta service and `pa` CLI. A standard WSGI web app does not run FastAPI directly. PythonAnywhere currently documents ASGI support as experimental and says static mappings and a full web UI are not available for ASGI sites. Follow [backend/PYTHONANYWHERE.md](backend/PYTHONANYWHERE.md) and PythonAnywhere's [ASGI CLI guide](https://help.pythonanywhere.com/pages/ASGICommandLine/). Put the private `.env` file at `backend/.env` on the host; the settings loader reads that path.

### Vercel frontend

Import this GitHub repository into Vercel with:

- Root Directory: `frontend`
- Framework: Next.js
- Build Command: `npm run build`
- Environment variable: `NEXT_PUBLIC_API_URL=https://YOUR-PYTHONANYWHERE-DOMAIN`

Redeploy after setting the variable. Then put the exact deployed Vercel origin in the backend's `FRONTEND_URL` and restart the ASGI site. Frontend API requests use this variable; production builds fail if it is missing.

## API routes

- `GET /health`
- `POST /api/v1/image/analyze` (multipart field `file`)
- `POST /api/v1/fact/check` (JSON `{ "claim": "..." }`)
- `POST /api/v1/website/check` (JSON `{ "url": "..." }`)

Fact checking uses Brave results when `BRAVE_API_KEY` is configured. Otherwise, the backend uses Gemini's server-side Google Search grounding, which needs only `GEMINI_API_KEY`. Citations are built only from validated search metadata; missing or uncited evidence becomes insufficient evidence. Website checking uses Google Safe Browsing when configured and reports unavailable when its key is missing. Image classification can use the Hugging Face remote provider to avoid installing PyTorch on PythonAnywhere; a missing token/provider produces an unavailable error, never a made-up result.

## Operational notes

The image model's published scope is limited and its model card specifies non-commercial use; confirm licensing and evaluate it on representative data before relying on it. The API uses in-memory rate limits, so limits are per process. Provider credentials and request bodies are not logged.

