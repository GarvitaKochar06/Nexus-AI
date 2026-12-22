# Nexus AI

A personal workspace for searching documents, planning tasks and tracking job applications. Built with Next.js 16, TypeScript, FastAPI and SQLAlchemy.

![Nexus landing page](docs/landing.png)

[Watch the 12-second walkthrough](docs/library.mp4) · [View the assistant](frontend/public/library.png)

## Ask your documents

Sign up, open **Second Brain** and upload a text-based PDF, TXT or Markdown file. Open **AI Assistant** and ask a question using terms from the document. Each result includes the filename, original passage and page number. Deleting a document removes its extracted text.

![Search results with a citation to page two](frontend/public/library.png)

The server splits pages into overlapping 100-word passages and ranks them by inverse-frequency weighted keyword overlap. With the quantized all-MiniLM-L6-v2 model installed, search combines cosine similarity and keyword overlap. The first query indexes passages locally. Without the model, keyword search remains available. Results include up to three passages.

With a server-side Gemini key, a checkbox lets users send the question and matching excerpts to Gemini for a grounded answer. Search works without a key. When generation fails, the original passages remain available. Check claims against the excerpts.

The library accepts up to 20 files per user, 2 MB per file, 50 PDF pages and 150,000 extracted characters per file. Scans require OCR before upload. Extracted text is stored in the application database. Use synthetic documents for demos.

## Run locally

Use Python 3.12 and a current Node.js LTS release. Run these commands in separate terminals from the repository root.

### API

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python fetch_model.py
python upgrade_jobs.py
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

On macOS or Linux use `source .venv/bin/activate`. SQLite is the default. Back up any existing database before running the idempotent job application schema upgrade. The API creates missing tables on startup.

Set a unique random `SECRET_KEY` in backend/.env before sharing a deployment. Optional settings include `DATABASE_URL`, `GEMINI_API_KEY` and `GEMINI_MODEL`. Keep keys out of client code and Git. [Local API docs](http://127.0.0.1:8000/docs)

### Web app

```powershell
cd frontend
npm ci
npm run dev
```

Open [Nexus](http://127.0.0.1:3000/signup). For a separate API host, configure NEXT_PUBLIC_API_URL before building and allow the web origin in backend CORS_ORIGINS.

## Resume review and provider setup

Open /resume to upload a document or select one already in your library. Paste a role description to see matched lines, missing terms and section suggestions. Use Print to save the comparison.

Run python fetch_model.py from backend for local semantic search. Render starts this download in the background. The [MiniLM model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) uses English WordPiece tokens and 384-dimensional vectors. The app stores vectors with the document and deletes them together.

Set WEB_ORIGIN and API_ORIGIN to the exact public web and API origins without trailing slashes. Include the web origin in CORS_ORIGINS. For each enabled provider configure the following server environment variables and register the callback under the API origin.

| Provider | Server settings | Callback path |
| --- | --- | --- |
| Google | GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET | /api/v1/oauth/google/callback |
| GitHub | GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET | /api/v1/oauth/github/callback |

Sign-in buttons appear only for configured providers. Existing password accounts are never automatically merged by email. The provider must return a verified email. Keep a stable random SECRET_KEY in deployment settings or sessions will expire on restart. Use persistent PostgreSQL for hosted data. Do not commit secrets.

## Verification

| Check | Local result |
| --- | --- |
| Backend, run python -m pytest from backend | 10 passed with MiniLM installed, including cross-account checks, semantic retrieval and simulated Gemini and Google responses |
| Retrieval smoke test | Correct first page for 5 of 5 hand-written questions across three synthetic passages. One unrelated query returned no matches |
| Integration, run node scripts/test-frontend.mjs from frontend against a local test API | Passed. Creates a sample account and task |
| Production frontend build, run npm run build -- --webpack | Passed |
| Chrome walkthrough | Signup, two-page PDF upload, page 2 evidence, deletion and mobile layout at 390 px passed |

The small retrieval test checks regressions. It does not measure real-world accuracy or generated answer quality. Live Gemini responses have not been evaluated.

## Scope

The document assistant answers each query independently. The older /ai/completion route is a separate sandbox. Task and memory APIs, dashboard counts and the /api/v1/career/applications endpoints require authentication. Some dashboard activity, skills, opportunities and plan information are sample data. Payments remain in sandbox mode. Resume matching is rule-based and uses a curated technical vocabulary. It does not rewrite your resume or predict an ATS score.

This is a portfolio prototype. Before opening public uploads, add resource isolation for PDF processing, provider quotas and production monitoring.

## License

Copyright © 2026 Nexus AI. All rights reserved.

