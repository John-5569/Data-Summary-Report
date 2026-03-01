"""
main.py – FastAPI application entry point.
"""

from __future__ import annotations

import asyncio
import os
import traceback
from typing import Any, Dict, List

import httpx
from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from schemas import DatasetSummary
from services.summary_service import analyze_file

app = FastAPI(title="Data Analyzer API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024
ALLOWED_EXTENSIONS  = {".csv", ".json", ".xlsx", ".xls"}

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL   = "llama-3.1-8b-instant"   # smaller/faster model = fewer tokens used per min


class AIMessage(BaseModel):
    role: str
    content: str

class AIReportRequest(BaseModel):
    messages: List[AIMessage]


@app.get("/health", tags=["Health"])
async def health_check() -> dict:
    return {"status": "ok"}


@app.post("/upload-file/", response_model=DatasetSummary, tags=["Data Analysis"])
async def upload_file_endpoint(file: UploadFile = File(...)) -> DatasetSummary:
    filename = file.filename or ""
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail=f"Unsupported file type '{ext}'.")

    raw_bytes: bytes = await file.read()

    if not raw_bytes or not raw_bytes.strip():
        raise HTTPException(status_code=422, detail="Uploaded file is empty.")

    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 50 MB).")

    try:
        return analyze_file(raw_bytes, ext)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Unexpected error processing file.")


@app.post("/ai-report/", tags=["AI Report"])
async def ai_report(request: AIReportRequest) -> Dict[str, Any]:
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="GROQ_API_KEY is not configured on the server.",
        )

    messages = [{"role": m.role, "content": m.content} for m in request.messages]

    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "max_tokens": 600,      # reduced from 1024 to stay under TPM limit
        "temperature": 0.7,
    }

    # Retry up to 3 times with backoff if rate limited
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    GROQ_API_URL,
                    headers={
                        "Authorization": f"Bearer {GROQ_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )

            data = response.json()

            # Rate limited — wait and retry
            if response.status_code == 429:
                retry_after = int(response.headers.get("retry-after", 15))
                wait_time = max(retry_after, 10) + (attempt * 5)
                await asyncio.sleep(wait_time)
                continue

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Groq API error: {data}",
                )

            text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return {"content": [{"type": "text", "text": text}]}

        except httpx.TimeoutException:
            if attempt == 2:
                raise HTTPException(status_code=504, detail="Groq API timed out.")
            await asyncio.sleep(5)
        except HTTPException:
            raise
        except Exception as exc:
            traceback.print_exc()
            raise HTTPException(status_code=502, detail=f"Failed to reach Groq API: {str(exc)}")

    raise HTTPException(status_code=429, detail="Groq rate limit exceeded. Please wait 30 seconds and retry failed sections.")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
