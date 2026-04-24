import os
import re
import time
import uuid
import zipfile
import tempfile
from pathlib import Path
from datetime import datetime
from typing import Optional, Tuple, Dict, Any

import httpx

from fastapi import (
    APIRouter, Depends, HTTPException,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from models.base import get_db
from models.scan import Scan, Finding
from models.ide import IDESession, IDEAnnotation
from models.user import User
from core.dependencies import get_current_user

# OpenRouter model for IDE "Fix with AI" (single-line replacement).
IDE_FIX_MODEL = os.getenv(
    "IDE_FIX_MODEL",
    "google/gemma-4-31b-it:free",
)
# Used when the primary is rate-limited (429) after internal retries.
IDE_FIX_MODEL_FALLBACK = os.getenv(
    "IDE_FIX_MODEL_FALLBACK",
    "meta-llama/llama-3.1-8b-instruct:free",
)
OPENROUTER_MAX_RETRIES = int(os.getenv("OPENROUTER_MAX_RETRIES", "6"))
OPENROUTER_BASE = os.getenv(
    "OPENROUTER_BASE_URL",
    "https://openrouter.ai/api/v1",
)

router = APIRouter(
    prefix="/api/v1/ide",
    tags=["ide"],
)


def _resolve_path_in_contents(
    contents: Optional[Dict[str, Any]], path: str
) -> Tuple[Optional[str], Optional[str]]:
    """Match file path the same way as get_file: exact key or suffix overlap."""
    contents = contents or {}
    if not path:
        return None, None
    if path in contents:
        return path, contents[path]
    for k, v in contents.items():
        if k.endswith(path) or path.endswith(k):
            return k, v
    return None, None


def _openrouter_retry_wait_s(response: httpx.Response, attempt: int) -> float:
    ra = (response.headers.get("Retry-After") or "").strip()
    if ra:
        try:
            return min(float(ra), 120.0)
        except ValueError:
            pass
    return min(2.0 ** attempt + 0.5, 60.0)


def _openrouter_post_chat(
    client: httpx.Client,
    *,
    url: str,
    headers: dict,
    body: dict,
) -> httpx.Response:
    """
    POST to OpenRouter; retry on 429 / transient 5xx with backoff
    and Retry-After when present.
    """
    last_resp: httpx.Response | None = None
    for attempt in range(OPENROUTER_MAX_RETRIES):
        resp = client.post(url, headers=headers, json=body)
        last_resp = resp
        if resp.status_code < 400:
            return resp
        if (
            resp.status_code in (429, 500, 502, 503, 504)
            and attempt < OPENROUTER_MAX_RETRIES - 1
        ):
            wait = _openrouter_retry_wait_s(resp, attempt)
            time.sleep(wait)
            continue
        return resp
    if last_resp is not None:
        return last_resp
    raise HTTPException(502, "OpenRouter: empty response to chat request")


def _openrouter_ide_suggest_line(
    *,
    file_path: str,
    line_number: int,
    original_line: str,
    vuln_type: str,
    message: str,
    context_before: str,
    context_after: str,
) -> str:
    key = os.getenv("OPENROUTER_API_KEY", "")
    if not key:
        raise HTTPException(
            503, "OPENROUTER_API_KEY not configured for AI fixes"
        )

    system = (
        "You are an expert appsec engineer. The user will fix exactly ONE line "
        "in a source file, or remove it if the safest action is to delete a "
        "leaky/logged secret, dead code, or debug print. "
        "Reply with either: (1) a single new line of code, OR (2) exactly the "
        "token __DELETE_LINE__ to remove the line. No code fences, no quotes "
        "around the line, no commentary before or after."
    )
    user = (
        f"File: {file_path}\n"
        f"Line {line_number} to replace:\n{original_line}\n\n"
        f"Finding type: {vuln_type}\n"
        f"Description: {message}\n\n"
        f"--- preceding lines ---\n{context_before}\n"
        f"--- following lines ---\n{context_after}\n\n"
        "Write the one replacement line (same language), or __DELETE_LINE__ "
        "if removal is the correct fix."
    )
    url = f"{OPENROUTER_BASE.rstrip('/')}/chat/completions"
    headers = {
        "Authorization":  f"Bearer {key}",
        "HTTP-Referer":  "https://shieldsentinel.io",
        "X-Title":        "ShieldSentinel",
        "Content-Type":  "application/json",
    }
    body_base = {
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "max_tokens":  1500,
        "temperature": 0.15,
    }
    models_order = [m for m in (IDE_FIX_MODEL, IDE_FIX_MODEL_FALLBACK) if m]
    seen: set[str] = set()
    models: list[str] = []
    for m in models_order:
        if m not in seen:
            seen.add(m)
            models.append(m)

    last_error = ""
    with httpx.Client(timeout=90.0) as client:
        for midx, model in enumerate(models):
            body = {**body_base, "model": model}
            resp = _openrouter_post_chat(client, url=url, headers=headers, body=body)
            if resp.status_code == 429 and midx + 1 < len(models):
                time.sleep(1.0)
                continue
            if resp.status_code >= 400:
                try:
                    err = resp.json().get("error", {})
                    last_error = err.get("message", resp.text)[:500]
                except Exception:
                    last_error = (resp.text or str(resp.status_code))[:500]
                if (
                    midx + 1 < len(models)
                    and resp.status_code in (429, 503, 502, 500)
                ):
                    time.sleep(0.8)
                    continue
                if resp.status_code == 429:
                    raise HTTPException(
                        503,
                        "OpenRouter rate limit after retries. Wait 1–2 minutes, "
                        "or set IDE_FIX_MODEL / IDE_FIX_MODEL_FALLBACK to another free model.",
                    )
                raise HTTPException(
                    502, f"OpenRouter error: {last_error or resp.status_code}"
                )
            data = resp.json()
            break
        else:
            raise HTTPException(
                502, last_error or "OpenRouter: no successful response"
            )

    if "error" in data:
        err = data["error"].get("message", "OpenRouter error")
        raise HTTPException(502, err)

    raw = (
        data.get("choices", [{}])[0]
        .get("message", {})
        .get("content", "")
        or ""
    ).strip()
    if not raw:
        raise HTTPException(502, "Model returned an empty response")

    if "```" in raw:
        block = re.split(r"```\w*\n?", raw, maxsplit=1)[-1]
        block = block.split("```", 1)[0]
        raw = block.strip()

    first_line = raw.splitlines()[0].strip() if raw else ""
    if not first_line:
        raise HTTPException(502, "Could not parse a fixed line from the model")
    return first_line


def _session_to_dict(
    session: IDESession, db: Session
) -> dict:
    scan = None
    if session.scan_id:
        scan = db.query(Scan).filter(
            Scan.id == session.scan_id
        ).first()

    return {
        "id":              str(session.id),
        "source_type":     session.source_type,
        "repo_url":        session.repo_url,
        "repo_name":       session.repo_name,
        "zip_filename":    session.zip_filename,
        "status":          session.status,
        "error_message":   session.error_message,
        "file_tree":       session.file_tree or [],
        "security_score":  session.security_score,
        "total_findings":  session.total_findings,
        "file_scores":     session.file_scores or {},
        "languages_detected":
            session.languages_detected or [],
        "created_at":
            session.created_at.isoformat(),
        "scan": {
            "id":         str(scan.id),
            "status":     scan.status,
            "risk_score": scan.risk_score,
            "risk_grade": scan.risk_grade,
        } if scan else None,
    }


@router.get("/{session_id}")
async def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(
            404, "IDE session not found"
        )
    return _session_to_dict(session, db)


@router.get("/{session_id}/file")
async def get_file(
    session_id: str,
    path: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    contents = session.file_contents or {}
    resolved_path, content = _resolve_path_in_contents(contents, path)
    if resolved_path is not None and content is not None:
        path = resolved_path

    if content is None:
        if session.clone_path:
            disk_path = Path(
                session.clone_path
            ) / path
            if disk_path.exists():
                try:
                    content = disk_path.read_text(
                        encoding="utf-8",
                        errors="replace",
                    )
                except Exception:
                    pass

    if content is None:
        raise HTTPException(
            404, f"File not found: {path}"
        )

    annotations = db.query(IDEAnnotation).filter(
        IDEAnnotation.session_id ==
        uuid.UUID(session_id),
        IDEAnnotation.file_path == path,
        IDEAnnotation.is_resolved == False,
    ).all()

    ext_lang = {
        ".py":    "python",
        ".js":    "javascript",
        ".ts":    "typescript",
        ".jsx":   "javascript",
        ".tsx":   "typescript",
        ".java":  "java",
        ".php":   "php",
        ".go":    "go",
        ".rb":    "ruby",
        ".cs":    "csharp",
        ".cpp":   "cpp",
        ".c":     "c",
        ".rs":    "rust",
        ".html":  "html",
        ".css":   "css",
        ".json":  "json",
        ".yaml":  "yaml",
        ".yml":   "yaml",
        ".md":    "markdown",
        ".sh":    "shell",
        ".bash":  "shell",
        ".sql":   "sql",
        ".toml":  "toml",
        ".tf":    "hcl",
    }
    ext = Path(path).suffix.lower()
    language = ext_lang.get(ext, "plaintext")

    score = (
        (session.file_scores or {}).get(path, 100)
    )

    return {
        "path":      path,
        "content":   content,
        "language":  language,
        "score":     score,
        "annotations": [
            {
                "id":        str(a.id),
                "line":      a.line_number,
                "column":    a.column_number,
                "type":      a.annotation_type,
                "vuln_type": a.vuln_type,
                "severity":  a.severity,
                "message":   a.message,
                "quick_fix": a.quick_fix,
            }
            for a in annotations
        ],
    }


@router.get("/{session_id}/findings")
async def get_session_findings(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    if not session.scan_id:
        return {"findings_by_file": {}, "total": 0}

    findings = db.query(Finding).filter(
        Finding.scan_id == session.scan_id,
    ).all()

    by_file: dict = {}
    no_file = []

    for f in findings:
        if f.file_path:
            fp = f.file_path
            if fp not in by_file:
                by_file[fp] = []
            by_file[fp].append({
                "id":          str(f.id),
                "vuln_type":   f.vuln_type,
                "severity":    f.severity,
                "line_number": f.line_number,
                "description": f.description,
                "evidence":    f.evidence,
                "attack_worked": f.attack_worked,
                "quick_fix":   f.quick_fix,
                "ai_fix":      f.ai_fix,
            })
        else:
            no_file.append({
                "id":        str(f.id),
                "vuln_type": f.vuln_type,
                "severity":  f.severity,
                "url":       f.url,
                "description": f.description,
                "attack_worked": f.attack_worked,
            })

    return {
        "findings_by_file": by_file,
        "no_file":          no_file,
        "total":            len(findings),
        "total_attacked":   sum(
            1 for f in findings
            if f.attack_worked
        ),
    }


@router.post("/{session_id}/suggest-fix")
async def suggest_fix(
    session_id: str,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return a single-line AI fix for a given finding (OpenRouter, IDE_FIX_MODEL).
    """
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    file_path = (payload.get("file_path") or "").strip()
    line_number = int(payload.get("line_number") or 0)
    vuln_type = (payload.get("vuln_type") or "").strip() or "security issue"
    message = (payload.get("message") or "").strip() or "Fix the vulnerability"

    if not file_path or line_number < 1:
        raise HTTPException(400, "file_path and line_number are required")

    contents = session.file_contents or {}
    can_path, text = _resolve_path_in_contents(contents, file_path)
    if not can_path or text is None:
        raise HTTPException(404, f"File not in workspace: {file_path}")

    lines = text.split("\n")
    if line_number > len(lines):
        raise HTTPException(400, "line_number is past end of file")

    original = lines[line_number - 1]
    start = max(0, line_number - 6)
    end = min(len(lines), line_number + 5)
    before = "\n".join(lines[start : line_number - 1])
    after = "\n".join(lines[line_number:end])

    try:
        fixed = _openrouter_ide_suggest_line(
            file_path=can_path,
            line_number=line_number,
            original_line=original,
            vuln_type=vuln_type,
            message=message,
            context_before=before,
            context_after=after,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(502, f"AI suggest failed: {str(e)[:200]}")

    return {
        "fixed_line":  fixed,
        "file_path":   can_path,
        "line_number": line_number,
        "model":       IDE_FIX_MODEL,
    }


def _commit_ide_line_fix(
    session: IDESession,
    session_id: str,
    file_path: str,
    line_num: int,
    fixed_code: str,
    finding_id: Optional[str],
    db: Session,
) -> dict:
    """
    Persist a single-line replace or __DELETE_LINE__ for IDE workspace files.
    """
    contents = dict(session.file_contents or {})
    can_path, file_text = _resolve_path_in_contents(contents, file_path)
    if can_path is None or file_text is None:
        raise HTTPException(404, f"File not in workspace: {file_path}")
    file_path = can_path
    lines = file_text.split("\n")
    if fixed_code == "__DELETE_LINE__":
        if 0 < line_num <= len(lines):
            del lines[line_num - 1]
    else:
        if 0 < line_num <= len(lines):
            lines[line_num - 1] = fixed_code
    session.file_contents = {**contents, file_path: "\n".join(lines)}

    db.query(IDEAnnotation).filter(
        IDEAnnotation.session_id ==
        uuid.UUID(session_id),
        IDEAnnotation.file_path == file_path,
        IDEAnnotation.line_number == line_num,
    ).update({"is_resolved": True,
              "resolved_at": datetime.utcnow()})

    if finding_id:
        db.query(Finding).filter(
            Finding.id == uuid.UUID(finding_id)
        ).update({
            "fix_verified":    True,
            "fix_verified_at": datetime.utcnow(),
        })

    db.commit()

    if session.scan_id:
        file_scores = dict(session.file_scores or {})
        current_score = file_scores.get(
            file_path, 100
        )
        file_scores[file_path] = min(
            100, current_score + 15
        )
        session.file_scores = file_scores
        db.commit()

    return {
        "status":     "applied",
        "file_path":  file_path,
        "line":       line_num,
        "new_score":
            (session.file_scores or {})
            .get(file_path, 100),
    }


@router.post("/{session_id}/fix")
async def apply_fix(
    session_id: str,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    raw_path = (payload.get("file_path") or "").strip()
    line_num = int(payload.get("line_number") or 0)
    finding_id = payload.get("finding_id")
    fixed_raw = payload.get("fixed_code")
    if fixed_raw is None:
        raise HTTPException(400, "file_path and fixed_code required")
    fixed_code = fixed_raw.strip() if isinstance(fixed_raw, str) else str(fixed_raw).strip()

    if not raw_path or not fixed_code:
        raise HTTPException(
            400, "file_path and fixed_code required"
        )

    try:
        return _commit_ide_line_fix(
            session,
            session_id,
            raw_path,
            line_num,
            fixed_code,
            str(finding_id) if finding_id else None,
            db,
        )
    except HTTPException:
        raise


@router.post("/{session_id}/fix-all")
async def fix_all(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    if not session.scan_id:
        return {"applied": 0, "skipped": 0}

    findings = db.query(Finding).filter(
        Finding.scan_id == session.scan_id,
        Finding.attack_worked == True,
        Finding.severity.in_(
            ["critical", "high"]
        ),
        Finding.file_path != None,
        Finding.line_number != None,
    ).all()

    contents = dict(session.file_contents or {})
    file_scores = dict(session.file_scores or {})
    applied_count = 0
    skipped_count = 0
    modified_files = set()

    for f in findings:
        ai = f.ai_fix
        qf = f.quick_fix
        fix = None

        if ai and isinstance(ai, dict):
            defs = ai.get("defense_examples", [])
            if defs:
                fix = defs[0].get("code_after")
        if not fix and qf:
            fix = qf

        if not fix or f.file_path not in contents:
            skipped_count += 1
            continue

        lines = contents[f.file_path].split("\n")
        ln = f.line_number
        if 0 < ln <= len(lines):
            lines[ln - 1] = fix
            contents[f.file_path] = "\n".join(lines)
            applied_count += 1
            modified_files.add(f.file_path)

            f.fix_verified = True
            f.fix_verified_at = datetime.utcnow()
        else:
            skipped_count += 1

    for fp in modified_files:
        file_scores[fp] = min(
            100,
            file_scores.get(fp, 50) + 25,
        )

    session.file_contents = contents
    session.file_scores = file_scores
    db.commit()

    db.query(IDEAnnotation).filter(
        IDEAnnotation.session_id ==
        uuid.UUID(session_id),
        IDEAnnotation.file_path.in_(
            list(modified_files)
        ),
    ).update(
        {"is_resolved": True,
         "resolved_at": datetime.utcnow()},
        synchronize_session="fetch",
    )
    db.commit()

    return {
        "applied":        applied_count,
        "skipped":        skipped_count,
        "modified_files": list(modified_files),
    }


@router.get("/{session_id}/download")
async def download_zip(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    contents = session.file_contents or {}
    if not contents:
        raise HTTPException(
            400, "No file contents available"
        )

    tmp = tempfile.NamedTemporaryFile(
        suffix=".zip", delete=False
    )
    tmp.close()

    report_lines = [
        "# ShieldSentinel Security Report",
        f"Repo: {session.repo_name or 'uploaded code'}",
        f"Score: {session.security_score or 'N/A'}/100",
        f"Date: {datetime.utcnow().strftime('%Y-%m-%d')}",
        "",
        "## Findings Summary",
    ]

    if session.scan_id:
        findings = db.query(Finding).filter(
            Finding.scan_id == session.scan_id,
            Finding.attack_worked == True,
        ).all()
        for f in findings:
            report_lines.append(
                f"- [{f.severity.upper()}] "
                f"{f.vuln_type} in "
                f"{f.file_path or 'N/A'}"
                f" line {f.line_number or 'N/A'}"
            )

    with zipfile.ZipFile(
        tmp.name, "w",
        compression=zipfile.ZIP_DEFLATED,
    ) as zf:
        for fp, content in contents.items():
            zf.writestr(fp, content)
        zf.writestr(
            "SECURITY_REPORT.md",
            "\n".join(report_lines),
        )

    name = (
        session.repo_name or "code"
    ).replace("/", "_")
    date_str = datetime.utcnow().strftime(
        "%Y%m%d"
    )
    filename = f"{name}_secured_{date_str}.zip"

    return FileResponse(
        tmp.name,
        filename=filename,
        media_type="application/zip",
    )


@router.post("/{session_id}/chat")
async def ide_chat(
    session_id: str,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    message = payload.get("message", "")
    current_file = payload.get("current_file", "")
    current_line = payload.get("current_line", 0)

    if not message:
        raise HTTPException(400, "Message required")

    ctx_parts = [
        f"Repository: "
        f"{session.repo_name or 'uploaded code'}",
        f"Security Score: "
        f"{session.security_score or 'N/A'}/100",
        f"Total Findings: {session.total_findings}",
    ]

    if current_file and session.file_contents:
        contents = session.file_contents or {}
        can_path, fc = _resolve_path_in_contents(
            contents, str(current_file)
        )
        if can_path and fc is not None:
            lines = fc.split("\n")
            cl = int(current_line or 0) or 1
            start = max(0, cl - 5)
            end = min(
                len(lines), cl + 10
            )
            snippet = "\n".join(
                lines[start:end]
            )
            ctx_parts.append(
                f"\nCurrent file: {can_path}"
                f" (near line {cl}):\n"
                f"```\n{snippet[:2000]}\n```"
            )

    system = (
        "You are ShieldSentinel IDE Agent — an expert "
        "security engineer reviewing code.\n"
        f"{chr(10).join(ctx_parts)}\n\n"
        "Rules:\n"
        "- Give specific, actionable code fixes.\n"
        "- Show before/after code examples.\n"
        "- Reference exact file paths and lines.\n"
        "- Be concise. Max 3 paragraphs.\n"
        "- Use markdown with code blocks."
    )

    import redis as sync_redis, json as _json
    r = sync_redis.from_url(
        os.getenv("REDIS_URL", "redis://redis:6379/0"),
        decode_responses=True,
    )
    hist_key = f"ide_chat:{session_id}"
    history = _json.loads(
        r.get(hist_key) or "[]"
    )
    history.append({
        "role": "user", "content": message
    })

    from packages.ai.llm_router import LLMRouter
    try:
        reply = LLMRouter().chat(
            messages=history,
            system=system,
            max_tokens=1500,
        )
    except Exception as e:
        raise HTTPException(
            500, f"AI unavailable: {str(e)[:80]}"
        )

    history.append({
        "role": "assistant", "content": reply
    })
    r.setex(hist_key, 86400,
            _json.dumps(history[-20:]))

    return {"reply": reply}


@router.post("/{session_id}/chat-apply")
async def ide_chat_apply(
    session_id: str,
    payload: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Use the same OpenRouter one-line model as suggest-fix, then persist like Fix with AI.
    """
    session = db.query(IDESession).filter(
        IDESession.id == uuid.UUID(session_id),
        IDESession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(404, "Session not found")

    file_path = (payload.get("file_path") or "").strip()
    line_number = int(payload.get("line_number") or 0)
    user_msg = (payload.get("message") or "").strip() or (
        "Apply a secure fix to this line."
    )

    if not file_path or line_number < 1:
        raise HTTPException(400, "file_path and line_number are required")

    contents = session.file_contents or {}
    can_path, text = _resolve_path_in_contents(contents, file_path)
    if not can_path or text is None:
        raise HTTPException(404, f"File not in workspace: {file_path}")

    lines = text.split("\n")
    if line_number > len(lines):
        raise HTTPException(400, "line_number is past end of file")

    original = lines[line_number - 1]
    start = max(0, line_number - 6)
    end = min(len(lines), line_number + 5)
    before = "\n".join(lines[start : line_number - 1])
    after = "\n".join(lines[line_number:end])

    try:
        fixed = _openrouter_ide_suggest_line(
            file_path=can_path,
            line_number=line_number,
            original_line=original,
            vuln_type="Chat-guided line fix",
            message=user_msg,
            context_before=before,
            context_after=after,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(502, f"AI apply failed: {str(e)[:200]}")

    out = _commit_ide_line_fix(
        session,
        session_id,
        can_path,
        line_number,
        fixed,
        None,
        db,
    )
    return {**out, "model": IDE_FIX_MODEL}
