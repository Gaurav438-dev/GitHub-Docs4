# AI Event Management — The Agent Trio (FastAPI + Gemini + HTML/CSS/JS)

A full-stack **AI Event Planner** built with **Python (FastAPI + SQLite + SSE)** and a custom **HTML/CSS/JavaScript** studio.

## Features
- **Opening Experience:** Blurred event stage background with blue/black overlay, orange `"Well Come to Ai event Management"` popup, and black-and-white Sign In / Create Account flow.
- **Persistent User Data:** Saves accounts (salted SHA-256 passwords), profile pictures, event selections, guest lists, tasks, and chat history in both **SQLite** (`data/event_planner.db`) and browser `localStorage`.
- **3-Agent Collaboration Pipeline (SSE Streaming):**
  1. **Nova (Mastermind):** Breaks the event into structured steps and constraints.
  2. **Atlas (Workhorse):** Builds schedule, itemized budget, vendors, and tasks.
  3. **Aura (Devil's Advocate):** Runs deterministic math & time-clash checks + Gemini risk audit, sends flawed drafts back for revision, and powers the live client chat editor.
- **Dashboard Interface:** Green sidebar + white & skin-color workspace, top-right account profile chip, 4-card *Event Essentials* / *At a Glance* controls (Venue Designs, Merch & Collaterals, Linked Photographers), Guest List CSV export, Planning Timeline, Markdown export, and Print/PDF view.

## Run Locally (Python 3.10+)

```powershell
# 1. Activate or create virtual environment
.\.venv\Scripts\python.exe -m uvicorn server:app --reload --port 8000
```

Then open: `http://127.0.0.1:8000`

## Deploy (Single-Repo)
- **Vercel:** Push to GitHub and import into Vercel (`vercel.json` routes everything to `server.py`). Set `EVENT_DB_PATH=/tmp/event_planner.db` and optionally `GEMINI_API_KEY` in Vercel Environment Variables.
- **Render / Railway:** Build command `pip install -r requirements.txt`, Start command `uvicorn server:app --host 0.0.0.0 --port $PORT`.
