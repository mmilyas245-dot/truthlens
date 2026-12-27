# PythonAnywhere deployment

TruthLens uses the PythonAnywhere native ASGI service for FastAPI. PythonAnywhere documents ASGI deployment as experimental/beta and says it is not managed through the normal Web tab; use its `pa` command line tool. This is not a WSGI deployment. Do not choose the Flask/WSGI quickstart for this ASGI app.

## 1. Clone and install

In a PythonAnywhere Bash console (replace `YOUR_GITHUB_OWNER`):

```bash
git clone https://github.com/YOUR_GITHUB_OWNER/truthlens.git ~/truthlens
cd ~/truthlens/backend
python3.12 -m venv ~/.virtualenvs/truthlens
source ~/.virtualenvs/truthlens/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If Python 3.12 is unavailable for your account, use a Python version supported by the account and project dependencies.

## 2. Configure secrets

Create `~/truthlens/backend/.env` in the PythonAnywhere Files tab (or editor in Bash). Copy the keys from `.env.example`; set private values there. Do not commit or paste that file into GitHub. `app.config` loads that exact file path for the ASGI worker, so shell exports and a WSGI file are not required.

Set `FRONTEND_URL` to the actual Vercel production origin, with no trailing slash. `GEMINI_API_KEY` and `GEMINI_MODEL` configure Gemini fact checking. `BRAVE_API_KEY` is optional: when missing, fact checking uses Gemini's Google Search grounding. `SAFE_BROWSING_API_KEY` is optional; the website checker reports unavailable until it is configured. Set `INFERENCE_PROVIDER=hf_api` and `HF_API_TOKEN` for remote image inference. The Hugging Face token needs Inference Providers permission. Without it, image inference returns a clear unavailable response; the service will not fabricate a classification.

## 3. Create the ASGI site

Install/initialize PythonAnywhere's `pa` CLI following its current ASGI guide, then create the web app with this command (replace the account username):

```bash
/home/YOUR_USERNAME/.virtualenvs/truthlens/bin/uvicorn --app-dir /home/YOUR_USERNAME/truthlens/backend --uds ${DOMAIN_SOCKET} app.main:app
```

Use the account's actual PythonAnywhere host/region as prompted. PythonAnywhere's current ASGI CLI and UI are beta; its docs warn that details may change. Restart/reload using `pa` after updates as shown by `pa --help`/the ASGI guide.

The API's health check is `/health`. The three POST routes are `/api/v1/image/analyze`, `/api/v1/fact/check`, and `/api/v1/website/check`. The app returns JSON errors, uses request IDs, and allows the configured frontend origin. No static mapping is needed because Vercel serves the frontend.

## Account constraints and inference

The standard PythonAnywhere WSGI web app path cannot directly serve FastAPI. Native ASGI is the supported route documented by PythonAnywhere, but it remains experimental. The local Hugging Face Transformers/PyTorch path is intentionally not in `requirements.txt`, avoiding a multi-gigabyte install. `Organika/sdxl-detector` is listed by Hugging Face with an Inference API provider; remote calls still require a Hugging Face token and provider availability/quotas. The model card limits the detector's generality and specifies non-commercial use, so verify licensing for your use.

PythonAnywhere free accounts have tight CPU and disk quotas, and free outbound requests pass through an allowlist. Test each provider from the account. The TruthLens ASGI site is deployed at `milyas1.pythonanywhere.com`; manage it with `pa website get`, `pa website reload --domain milyas1.pythonanywhere.com`, and the corresponding `pa website` commands. Keep using native ASGI; do not replace it with a WSGI configuration.

## Deploy updates

```bash
cd ~/truthlens
git pull
source ~/.virtualenvs/truthlens/bin/activate
pip install -r backend/requirements.txt
```

Then restart the ASGI site with the PythonAnywhere CLI workflow.

