# PythonAnywhere ASGI deployment

The existing app is served with PythonAnywhere's ASGI/Uvicorn support. Keep its current web app and WSGI/ASGI configuration; do not replace it with a Flask WSGI entry point.

## Update the existing deployment

In a PythonAnywhere Bash console:

```bash
cd ~/truthlens
git pull --ff-only
workon truthlens
cd ~/truthlens/backend
pip install -r requirements.txt
python -c 'from app.main import app; print(app.title)'
```

Keep the existing ASGI configuration pointing at `app.main:app`, with working directory `~/truthlens/backend` and the existing `truthlens` virtualenv. Reload the web app in the PythonAnywhere Web tab or with the authorized `pa website reload --domain milyas1.pythonanywhere.com` CLI.

## Private environment

The app uses Pydantic Settings and loads `backend/.env` from the backend working directory. This file is ignored by Git. In the PythonAnywhere Files tab, open `/home/milyas1/truthlens/backend/.env` and set:

```dotenv
GEMINI_API_KEY=your-private-key
GEMINI_MODEL=gemini-3.8-flash
FRONTEND_URL=https://truthlens-ai-lover.vercel.app
APP_ENV=production
TRUST_PROXY=true
```

Enter the key only in this private file or another supported private environment setting. Never put it in GitHub, frontend variables, or a public `.env.example`. Save, then reload the ASGI app. `/health` reveals only whether the key is configured, not its value.

## Verify

```bash
curl -i https://milyas1.pythonanywhere.com/health
curl -i -X POST https://milyas1.pythonanywhere.com/api/v1/fact/check \
  -H 'Content-Type: application/json' \
  -d '{"claim":"The Eiffel Tower is in Paris."}'
```

Gemini claim assessment is model-knowledge-only. No search, citations, or threat database are configured. Image analysis returns an explicit unavailable response until a real detector is deployed.

