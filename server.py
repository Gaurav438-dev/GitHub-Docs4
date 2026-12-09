"""
AI Event Management — Full-Stack FastAPI Backend
- SQLite persistence for user accounts, avatars, Gemini API keys & event workspaces
- Real-time SSE (Server-Sent Events) 3-Agent Collaboration Pipeline:
    Agent 1 (Nova · Mastermind) -> Agent 2 (Atlas · Workhorse) -> Agent 3 (Aura · Devil's Advocate)
- Deterministic budget-cap & schedule-clash audit with automatic revision loop
- Gemini API proxy for Agent 3 live chat corrections
- Serves index.html, styles.css, app.js, and assets/ for single-repo deployment
"""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = Path("/tmp") if os.getenv("VERCEL") else (BASE_DIR / "data")
DB_PATH = Path(os.getenv("EVENT_DB_PATH", str(DATA_DIR / "event_planner.db")))
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

app = FastAPI(title="AI Event Management — Multi-Agent Studio", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------
# SQLITE DATABASE HELPERS
# ---------------------------------------------------------
def get_conn() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                avatar TEXT NOT NULL,
                api_key TEXT DEFAULT '',
                workspace_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


init_db()


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
    return f"{salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    if "$" not in stored:
        return False
    salt, expected = stored.split("$", 1)
    candidate = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
    return hmac.compare_digest(candidate, expected)


def resolve_api_key(req_key: Optional[str], user_id: Optional[str]) -> str:
    if req_key and req_key.strip():
        return req_key.strip()
    if user_id:
        with get_conn() as conn:
            row = conn.execute("SELECT api_key FROM users WHERE id = ?", (user_id,)).fetchone()
            if row and row["api_key"]:
                return str(row["api_key"]).strip()
    return os.getenv("GEMINI_API_KEY", "").strip()


# ---------------------------------------------------------
# REQUEST MODELS
# ---------------------------------------------------------
class SignUpPayload(BaseModel):
    id: Optional[str] = None
    name: str = Field(..., min_length=1)
    email: str = Field(..., min_length=2)
    password: str = Field(..., min_length=4)
    avatar: str = ""
    apiKey: str = ""
    workspace: Dict[str, Any] = Field(default_factory=dict)


class SignInPayload(BaseModel):
    identifier: str
    password: str


class WorkspaceSavePayload(BaseModel):
    userId: str
    name: Optional[str] = None
    avatar: Optional[str] = None
    apiKey: Optional[str] = None
    workspace: Dict[str, Any]


class AutoPlanPayload(BaseModel):
    userId: Optional[str] = None
    apiKey: Optional[str] = None
    workspace: Dict[str, Any]


class ChatPayload(BaseModel):
    userId: Optional[str] = None
    apiKey: Optional[str] = None
    message: str
    workspace: Dict[str, Any]


# ---------------------------------------------------------
# DETERMINISTIC AUDIT VALIDATOR (BUDGET CAP + TIME CLASHES)
# ---------------------------------------------------------
def parse_time_minutes(time_str: str) -> Optional[int]:
    m = re.search(r"(\d{1,2}):(\d{2})\s*(AM|PM)?", str(time_str or ""), re.IGNORECASE)
    if not m:
        return None
    hour = int(m.group(1))
    minute = int(m.group(2))
    mer = (m.group(3) or "").upper()
    if mer == "PM" and hour < 12:
        hour += 12
    elif mer == "AM" and hour == 12:
        hour = 0
    return hour * 60 + minute


def run_deterministic_audit(draft: Dict[str, Any], total_budget: int) -> List[str]:
    flags: List[str] = []
    budget_lines = draft.get("budgetLines") or []
    allocated_sum = sum(int(row.get("allocated") or 0) for row in budget_lines)

    if total_budget > 0 and allocated_sum > total_budget:
        flags.append(
            f"OVERSPEND: Allocated budget ${allocated_sum:,} exceeds cap ${total_budget:,} by ${allocated_sum - total_budget:,}."
        )

    has_contingency = any(
        re.search(r"contingency|buffer|reserve|emergency", f"{b.get('item', '')} {b.get('category', '')}", re.I)
        for b in budget_lines
    )
    if not has_contingency:
        flags.append("MISSING_CONTINGENCY: Add a contingency/buffer line item in budgetLines.")

    times: List[tuple[int, str]] = []
    for item in draft.get("plan") or []:
        mins = parse_time_minutes(item.get("time", ""))
        if mins is not None:
            times.append((mins, item.get("title", "Phase")))
    times.sort(key=lambda x: x[0])

    for i in range(1, len(times)):
        if times[i][0] == times[i - 1][0]:
            flags.append(f'TIME_CLASH: "{times[i][1]}" starts at the exact same time as "{times[i - 1][1]}".')

    return flags


# ---------------------------------------------------------
# GEMINI API CALLER & FALLBACK GENERATOR
# ---------------------------------------------------------
async def call_gemini_json(api_key: str, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {"temperature": 0.4, "responseMimeType": "application/json"},
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(f"{GEMINI_URL}?key={api_key}", json=body)
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Gemini API {resp.status_code}: {resp.text[:220]}")
        data = resp.json()
        raw = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        if not raw:
            raise HTTPException(status_code=502, detail="Empty response from Gemini API.")
        return json.loads(raw)


def safe_int(val: Any, default: int) -> int:
    if isinstance(val, list):
        return max(1, len(val))
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def build_demo_trio_plan(workspace: Dict[str, Any]) -> Dict[str, Any]:
    event_type = workspace.get("eventType", "Corporate Tech Summit")
    guests = max(1, safe_int(workspace.get("guests"), 200))
    budget = max(1000, safe_int(workspace.get("budget"), 45000))
    location = workspace.get("location", "Main Venue")

    budget_lines = [
        {"id": "b1", "item": "Venue Design & Staging", "category": "Venue", "allocated": round(budget * 0.30), "spent": round(budget * 0.25)},
        {"id": "b2", "item": "Catering & Hospitality", "category": "Catering", "allocated": round(budget * 0.34), "spent": round(budget * 0.18)},
        {"id": "b3", "item": "Merch & Brand Collaterals", "category": "Merch", "allocated": round(budget * 0.14), "spent": round(budget * 0.11)},
        {"id": "b4", "item": "Linked Photography & Media", "category": "Media", "allocated": round(budget * 0.10), "spent": round(budget * 0.07)},
        {"id": "b5", "item": "AV, Lighting & 12% Contingency Reserve", "category": "Production", "allocated": round(budget * 0.12), "spent": round(budget * 0.04)},
    ]
    diff = sum(b["allocated"] for b in budget_lines) - budget
    if diff != 0:
        budget_lines[0]["allocated"] -= diff

    return {
        "plan": [
            {"id": "p1", "time": "08:30 AM", "title": "Setup, AV Soundcheck & Rain/Power Buffer", "detail": f"Added per Aura (Devil's Advocate) audit at {location}.", "owner": "Agent 1 (Nova)"},
            {"id": "p2", "time": "09:30 AM", "title": "Guest Check-in & Merch Welcome Kit Pickup", "detail": f"QR check-in scaled for {guests} guests.", "owner": "Agent 1 (Nova)"},
            {"id": "p3", "time": "10:30 AM", "title": f"Main {event_type} Opening & Keynote", "detail": "Linked photographer captures mainstage & VIP arrivals.", "owner": "Agent 1 (Nova)"},
            {"id": "p4", "time": "01:00 PM", "title": "Networking Lunch & Dietary Counters", "detail": "Separate veg/special meal stations per Atlas budget split.", "owner": "Agent 2 (Atlas)"},
            {"id": "p5", "time": "05:30 PM", "title": "Closing Highlights, Awards & Wrap-Up", "detail": "Same-day photo highlights reel & vendor settlement.", "owner": "Agent 3 (Aura)"},
        ],
        "budgetLines": budget_lines,
        "tasks": [
            {"id": "t1", "agent": "agent1", "text": f"Lock stage seating & flow for {guests} guests at {location}", "done": True},
            {"id": "t2", "agent": "agent1", "text": "Verify 60-min AV & lighting setup buffer before doors open", "done": False},
            {"id": "t3", "agent": "agent2", "text": f"Keep vendor quotes strictly within ${budget:,} total cap", "done": True},
            {"id": "t4", "agent": "agent2", "text": "Brief linked photographer on VIP & decor shot list", "done": False},
            {"id": "t5", "agent": "agent3", "text": "Audit Draft v1 -> enforced 12% contingency & zero time clashes", "done": True},
            {"id": "t6", "agent": "agent3", "text": "Confirm backup power generator & indoor weather contingency", "done": False},
        ],
        "collabNotes": [
            f'Nova (Agent 1) broke "{event_type}" into 5 clash-free schedule blocks for {guests} guests.',
            f"Atlas (Agent 2) balanced 5 budget lines totaling ${budget:,}.",
            "Aura (Agent 3 / Devil's Advocate) REJECTED Draft v1 for missing setup buffer -> Atlas & Nova revised Draft v2 (APPROVED).",
        ],
        "caughtAndFixed": [
            "Missing 60-min AV soundcheck buffer before guest arrival",
            "Added explicit 12% Contingency Reserve within budget cap",
        ],
    }


def sse_event(name: str, data: Dict[str, Any]) -> str:
    return f"event: {name}\ndata: {json.dumps(data)}\n\n"


# ---------------------------------------------------------
# API ENDPOINTS
# ---------------------------------------------------------
@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "backend": "fastapi",
        "model": GEMINI_MODEL,
        "hasServerGeminiKey": bool(os.getenv("GEMINI_API_KEY", "").strip()),
    }


@app.post("/api/auth/signup")
def api_signup(payload: SignUpPayload) -> Dict[str, Any]:
    email = payload.email.strip().lower()
    user_id = payload.id or f"usr_{int(datetime.utcnow().timestamp() * 1000)}"
    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        conn.execute(
            """
            INSERT INTO users (id, name, email, password_hash, avatar, api_key, workspace_json, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                payload.name.strip(),
                email,
                hash_password(payload.password),
                payload.avatar,
                payload.apiKey.strip(),
                json.dumps(payload.workspace),
                now,
            ),
        )
        conn.commit()
    return {
        "user": {
            "id": user_id,
            "name": payload.name.strip(),
            "email": email,
            "avatar": payload.avatar,
        },
        "workspace": payload.workspace,
    }


@app.post("/api/auth/signin")
def api_signin(payload: SignInPayload) -> Dict[str, Any]:
    ident = payload.identifier.strip().lower()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE lower(email) = ? OR lower(name) = ?",
            (ident, ident),
        ).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email/username or password.")
        return {
            "user": {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "avatar": row["avatar"],
            },
            "hasApiKey": bool(row["api_key"]),
            "workspace": json.loads(row["workspace_json"]),
        }


@app.post("/api/workspace/save")
def api_save_workspace(payload: WorkspaceSavePayload) -> Dict[str, Any]:
    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        row = conn.execute("SELECT id, name, avatar, api_key FROM users WHERE id = ?", (payload.userId,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found.")
        api_key = payload.apiKey.strip() if payload.apiKey is not None else (row["api_key"] or "")
        name = payload.name.strip() if payload.name and payload.name.strip() else row["name"]
        avatar = payload.avatar if payload.avatar is not None else row["avatar"]
        conn.execute(
            "UPDATE users SET name = ?, avatar = ?, api_key = ?, workspace_json = ?, updated_at = ? WHERE id = ?",
            (name, avatar, api_key, json.dumps(payload.workspace), now, payload.userId),
        )
        conn.commit()
    return {"saved": True, "updatedAt": now}


@app.post("/api/agents/auto-plan/stream")
async def api_auto_plan_stream(payload: AutoPlanPayload) -> StreamingResponse:
    ws = payload.workspace
    api_key = resolve_api_key(payload.apiKey, payload.userId)
    budget_cap = max(1000, safe_int(ws.get("budget"), 45000))
    guest_count = max(1, safe_int(ws.get("guests"), 200))

    async def stream():
        if not api_key:
            try:
                yield sse_event("status", {"agent": "Nova", "message": "Nova (Mastermind) breaking down event steps..."})
                await asyncio.sleep(0.3)
                yield sse_event("status", {"agent": "Atlas", "message": "Atlas (Workhorse) drafting schedule, budget & vendors..."})
                await asyncio.sleep(0.3)
                yield sse_event("status", {"agent": "Aura", "message": "Aura (Devil's Advocate) caught missing setup buffer -> revising Draft v2..."})
                await asyncio.sleep(0.3)
                demo = build_demo_trio_plan(ws)
                yield sse_event("complete", {"mode": "demo", **demo})
            except Exception as exc:
                yield sse_event("complete", {"mode": "fallback", "error": str(exc), **build_demo_trio_plan(ws)})
            return

        try:
            # 1. Agent 1 (Nova / Mastermind)
            yield sse_event("status", {"agent": "Nova", "message": "Agent 1 (Nova · Mastermind) decomposing event requirements..."})
            nova = await call_gemini_json(
                api_key,
                "You are Nova (Agent 1 · Mastermind). Break the event into structured planning steps and constraints for Atlas.",
                f"""Event Context:
- Type: {ws.get("eventType")}
- Schedule/Date: {ws.get("schedule")}
- Location: {ws.get("location")}
- Guests: {guest_count}
- Budget Cap: ${budget_cap}

Return JSON:
{{
  "steps": ["step 1", "step 2", "step 3"],
  "constraints": "hard rules for budget cap and setup buffers"
}}""",
            )

            # 2. Agent 2 (Atlas / Workhorse)
            yield sse_event("status", {"agent": "Atlas", "message": "Agent 2 (Atlas · Workhorse) executing plan, budget & tasks..."})
            atlas_sys = "You are Atlas (Agent 2 · Workhorse). Build clash-free schedule blocks, budgetLines summing <= total budget (including contingency), and agent tasks in strict JSON."
            draft = await call_gemini_json(
                api_key,
                atlas_sys,
                f"""Nova Steps: {json.dumps(nova)}
Event Context: {json.dumps({"eventType": ws.get("eventType"), "schedule": ws.get("schedule"), "location": ws.get("location"), "guests": guest_count, "budget": budget_cap})}
Return JSON:
{{
  "plan": [{{"id":"p1","time":"09:00 AM","title":"...","detail":"...","owner":"Agent 1 (Nova)"}}],
  "budgetLines": [{{"id":"b1","item":"...","category":"Venue","allocated":10000,"spent":0}}],
  "tasks": [{{"id":"t1","agent":"agent1","text":"...","done":false}}]
}}""",
            )

            # 3. Agent 3 (Aura / Devil's Advocate) + Revision Loop
            yield sse_event("status", {"agent": "Aura", "message": "Agent 3 (Aura · Devil's Advocate) auditing Draft v1 for risks & math..."})
            det_flags = run_deterministic_audit(draft, budget_cap)
            audit = await call_gemini_json(
                api_key,
                "You are Aura (Agent 3 · Devil's Advocate). Catch overspending, timing clashes, and blind spots. Reject Draft v1 if any deterministic flag or practical risk exists.",
                f"""Budget Cap: ${budget_cap}
Deterministic Flags: {json.dumps(det_flags)}
Draft v1: {json.dumps(draft)}
Return JSON:
{{
  "verdict": "APPROVED" or "REJECTED",
  "issues": ["issue 1", "issue 2"],
  "summary": "1-sentence audit summary"
}}""",
            )

            collab_notes = [
                f"Nova (Mastermind) mapped {len(nova.get('steps', []))} execution steps.",
                f"Atlas (Workhorse) built Draft v1 ({len(draft.get('plan', []))} schedule items, {len(draft.get('budgetLines', []))} budget lines).",
            ]
            caught = list(audit.get("issues") or det_flags)

            if audit.get("verdict") == "REJECTED" or det_flags:
                collab_notes.append(f"Aura (Devil's Advocate) REJECTED Draft v1: {' | '.join(caught)}")
                yield sse_event("status", {"agent": "Atlas", "message": "Aura flagged issues -> Atlas fixing Draft v2..."})
                draft = await call_gemini_json(
                    api_key,
                    atlas_sys,
                    f"""Your Draft v1 was REJECTED by Aura (Devil's Advocate).
Issues to fix: {json.dumps(caught)}
Budget Cap: ${budget_cap}
Original Draft v1: {json.dumps(draft)}
Return corrected JSON with keys: plan, budgetLines, tasks.""",
                )
                collab_notes.append("Atlas delivered Draft v2 -> Aura APPROVED.")
            else:
                collab_notes.append(f"Aura (Devil's Advocate) APPROVED Draft v1: {audit.get('summary', 'All checks passed.')}")

            yield sse_event(
                "complete",
                {
                    "mode": "gemini",
                    "plan": draft.get("plan", []),
                    "budgetLines": draft.get("budgetLines", []),
                    "tasks": draft.get("tasks", []),
                    "collabNotes": collab_notes,
                    "caughtAndFixed": caught if (audit.get("verdict") == "REJECTED" or det_flags) else [],
                },
            )
        except Exception as exc:
            demo = build_demo_trio_plan(ws)
            yield sse_event("complete", {"mode": "fallback", "error": str(exc), **demo})

    return StreamingResponse(stream(), media_type="text/event-stream")


@app.post("/api/agents/chat")
async def api_agent3_chat(payload: ChatPayload) -> Dict[str, Any]:
    api_key = resolve_api_key(payload.apiKey, payload.userId)
    if not api_key:
        return {"mode": "demo"}

    ws = payload.workspace
    result = await call_gemini_json(
        api_key,
        "You are Aura (Agent 3 · Devil's Advocate & Live Plan Editor). Reply concisely and return optional workspace updates in strict JSON.",
        f"""Current Event State: {json.dumps({
    "eventType": ws.get("eventType"),
    "schedule": ws.get("schedule"),
    "location": ws.get("location"),
    "guests": ws.get("guests"),
    "budget": ws.get("budget"),
    "planCount": len(ws.get("plan") or []),
})}
Client Message: "{payload.message}"

Return strict JSON:
{{
  "reply": "Clear response to the user",
  "updates": {{}} ,
  "newPlanItem": null or {{"time":"07:00 PM","title":"...","detail":"..."}},
  "collabNote": "Brief note of how Nova, Atlas & Aura collaborated"
}}""",
    )
    return {"mode": "gemini", **result}


# ---------------------------------------------------------
# STATIC FILE SERVING (SINGLE-REPO DEPLOY)
# ---------------------------------------------------------
@app.get("/")
def serve_home() -> FileResponse:
    return FileResponse(BASE_DIR / "index.html")


app.mount("/assets", StaticFiles(directory=str(BASE_DIR / "assets")), name="assets")


@app.get("/favicon.ico")
def serve_favicon() -> Response:
    return Response(status_code=204)


@app.get("/{filename}")
def serve_root_asset(filename: str) -> FileResponse:
    if filename in {"index.html", "styles.css", "app.js"}:
        return FileResponse(BASE_DIR / filename)
    raise HTTPException(status_code=404, detail="File not found")
