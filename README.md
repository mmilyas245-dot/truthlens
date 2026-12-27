# TruthLens

**See Beyond the Content. Verify the Truth.** TruthLens is a Next.js frontend with a FastAPI backend for Gemini-only claim assessment and transparent URL heuristics.

## Current capabilities

- **Claim assessment:** Google Gemini using `google-genai`. The answer is based on model knowledge only; no live web search, citations, or independent source verification are performed.
- **Image detection:** unavailable until a genuine, calibrated image detector is configured. The API validates uploads and returns an explicit unavailable response; it does not invent labels or scores.
- **Website check:** URL structure and HTTPS heuristics only. No threat database is connected, so a result cannot establish that a site is safe.

## Run locally

Backend (Python 3.11+ recommended):

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Set `GEMINI_API_KEY` in the private `backend/.env` file. Do not commit it. `GEMINI_MODEL` defaults to `gemini-3.8-flash`.

Frontend:

```powershell
cd frontend
npm install
$env:NEXT_PUBLIC_API_URL = "http://localhost:8000"
npm run dev
```

## Production URLs

- Frontend: https://truthlens-ai-lover.vercel.app
- Backend: https://milyas1.pythonanywhere.com
- Health: https://milyas1.pythonanywhere.com/health

Configure `NEXT_PUBLIC_API_URL=https://milyas1.pythonanywhere.com` in Vercel. Configure Gemini credentials only in PythonAnywhere's private backend environment file or supported environment settings.

## Gemini model and cost

`gemini-3.8-flash` is listed as a stable model in Google's current model documentation. Check the current pricing page before use: free-tier model availability and quotas are account- and policy-dependent; free use is rate limited and is not unlimited. Google Search grounding is not available on the free tier for this model, so TruthLens does not enable it. See [Gemini models](https://ai.google.dev/gemini-api/docs/models) and [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing).

## API

- `GET /health`
- `POST /api/v1/fact/check` with `{ "claim": "..." }`
- `POST /api/v1/image/analyze` with multipart field `file`
- `POST /api/v1/website/check` with `{ "url": "..." }`

## Tests

From `backend`: `python -m pytest`. From `frontend`: `npm run typecheck` and `npm run build`.

