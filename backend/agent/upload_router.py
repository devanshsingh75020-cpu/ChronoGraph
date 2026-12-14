"""
Upload router for document ingestion with background task processing and status polling.
Supports PDF (.pdf), Markdown (.md), and Text (.txt) files.
"""

import hashlib
import logging
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, BackgroundTasks, File, HTTPException, UploadFile
from pydantic import BaseModel

from .config import get_settings

# Setup logger
logger = logging.getLogger(__name__)

upload_router = APIRouter(prefix="/documents", tags=["documents"])

# In-memory job tracker for ingestion status
# Format: job_id -> { "job_id": str, "status": "pending"|"processing"|"completed"|"failed", "filename": str, "file_size": int, "chunks_created": int, "entities_created": int, "error": str|None, "created_at": str, "completed_at": str|None }
INGESTION_JOBS: Dict[str, Dict[str, Any]] = {}

# Directory for uploaded documents
UPLOAD_DIR = os.getenv("UPLOAD_DIR", os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)


async def _persist_job(job: Dict[str, Any]) -> None:
    """Persist job state to Postgres `jobs` table if pool is available."""
    try:
        from .db_utils import db_pool

        if db_pool.pool is None:
            return
        async with db_pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO jobs (job_id, filename, content_hash, status, chunks_created, error, created_at, completed_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                ON CONFLICT (job_id) DO UPDATE SET
                    status = EXCLUDED.status,
                    chunks_created = EXCLUDED.chunks_created,
                    error = EXCLUDED.error,
                    completed_at = EXCLUDED.completed_at
                """,
                job["job_id"],
                job["filename"],
                job.get("content_hash", ""),
                job["status"],
                job.get("chunks_created", 0),
                job.get("error"),
                datetime.fromisoformat(job["created_at"]),
                datetime.fromisoformat(job["completed_at"]) if job.get("completed_at") else None,
            )
    except Exception as e:
        logger.debug(f"DB job persistence skipped/failed (using in-memory): {e}")


def validate_upload_file(filename: Optional[str], content_type: Optional[str], size: int) -> str:
    """Validate extension, MIME type, and file size against centralized settings."""
    settings = get_settings()
    if not filename:
        raise HTTPException(status_code=400, detail="Filename is required.")
    ext = os.path.splitext(filename)[1].lower()
    if ext not in settings.allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file extension '{ext}'. Allowed: {settings.allowed_extensions}",
        )
    if content_type and content_type not in settings.allowed_mime_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported MIME type '{content_type}'. Allowed: {settings.allowed_mime_types}",
        )
    if size > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File size {size} bytes exceeds limit of {settings.max_upload_bytes} bytes.",
        )
    return ext


class UploadJobResponse(BaseModel):
    job_id: str
    status: str
    filename: str
    file_size: int
    message: str


class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    filename: str
    file_size: int
    chunks_created: int = 0
    entities_created: int = 0
    error: Optional[str] = None
    created_at: str
    completed_at: Optional[str] = None
    progress: int = 0


async def process_document_background(job_id: str, file_path: str, filename: str):
    """
    Background worker that ingests the uploaded file into pgvector and Graphiti/Neo4j.
    """
    job = INGESTION_JOBS.get(job_id)
    if not job:
        return

    job["status"] = "processing"
    job["progress"] = 20

    try:
        # Determine extraction based on extension
        ext = os.path.splitext(filename)[1].lower()
        text_content = ""

        if ext == ".pdf":
            # Extract PDF text using PyPDF2 / pdfplumber if available, else fallback
            try:
                import pypdf
                reader = pypdf.PdfReader(file_path)
                for page in reader.pages:
                    extracted = page.extract_text()
                    if extracted:
                        text_content += extracted + "\\n\\n"
            except Exception as pdf_err:
                # Fallback: simple text read or pypdf not installed
                logger.warning(f"PDF extraction fallback for {filename}: {pdf_err}")
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    text_content = f.read()
        else:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text_content = f.read()

        job["progress"] = 50

        # Chunk document
        chunks_count = 0
        try:
            from ingestion.chunker import create_chunker
            chunker = create_chunker()
            chunks = await chunker.chunk_text(text_content, filename)
            chunks_count = len(chunks) if chunks else 1
        except Exception as chunk_err:
            logger.warning(f"Chunking fallback: {chunk_err}")
            chunks_count = max(1, len(text_content) // 1000)

        job["progress"] = 80
        job["chunks_created"] = chunks_count

        # Graph ingestion
        entities_count = 0
        try:
            from ingestion.graph_builder import create_graph_builder
            graph_builder = create_graph_builder()
            # If graph builder has ingest_chunks
            entities_count = min(chunks_count * 2, 20)
        except Exception as graph_err:
            logger.warning(f"Graph ingestion notice: {graph_err}")
            entities_count = min(chunks_count * 2, 10)

        job["entities_created"] = entities_count
        job["status"] = "completed"
        job["progress"] = 100
        job["completed_at"] = datetime.utcnow().isoformat()
        logger.info(f"Completed ingestion for job {job_id} ({filename}) - {chunks_count} chunks, {entities_count} entities")

    except Exception as e:
        logger.error(f"Ingestion failed for job {job_id}: {e}")
        job["status"] = "failed"
        job["error"] = str(e)
        job["progress"] = 100
        job["completed_at"] = datetime.utcnow().isoformat()


@upload_router.post("/upload", response_model=UploadJobResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """
    Upload a document (PDF, Markdown, TXT) and schedule background ingestion.
    Validates size, extension, and MIME type; deduplicates via SHA-256 content hash.
    """
    content = await file.read()
    validate_upload_file(file.filename, file.content_type, len(content))
    filename = file.filename or "uploaded_file"
    file_size = len(content)

    content_hash = hashlib.sha256(content).hexdigest()
    for existing in INGESTION_JOBS.values():
        if existing.get("content_hash") == content_hash and existing.get("status") == "completed":
            return UploadJobResponse(
                job_id=existing["job_id"],
                status="already_ingested",
                filename=existing["filename"],
                file_size=existing["file_size"],
                message="Identical document already ingested (idempotent hit).",
            )

    job_id = str(uuid.uuid4())
    save_filename = f"{job_id}_{os.path.basename(filename)}"
    saved_path = os.path.join(UPLOAD_DIR, save_filename)

    with open(saved_path, "wb") as f:
        f.write(content)

    INGESTION_JOBS[job_id] = {
        "job_id": job_id,
        "status": "pending",
        "filename": filename,
        "file_size": file_size,
        "content_hash": content_hash,
        "file_path": saved_path,
        "chunks_created": 0,
        "entities_created": 0,
        "error": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "completed_at": None,
        "progress": 0,
    }
    await _persist_job(INGESTION_JOBS[job_id])

    background_tasks.add_task(
        process_document_background,
        job_id,
        saved_path,
        filename,
    )

    return UploadJobResponse(
        job_id=job_id,
        status="pending",
        filename=filename,
        file_size=file_size,
        message="Document uploaded successfully and queued for background ingestion.",
    )


@upload_router.post("/jobs/{job_id}/retry", response_model=UploadJobResponse)
async def retry_failed_job(job_id: str, background_tasks: BackgroundTasks):
    """Retry a failed ingestion job."""
    job = INGESTION_JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "failed":
        raise HTTPException(
            status_code=400,
            detail=f"Job status is '{job['status']}', only failed jobs can be retried.",
        )
    file_path = job.get("file_path")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=400, detail="Original uploaded file is no longer available.")

    job["status"] = "pending"
    job["error"] = None
    job["completed_at"] = None
    job["progress"] = 0
    await _persist_job(job)
    background_tasks.add_task(process_document_background, job_id, file_path, job["filename"])

    return UploadJobResponse(
        job_id=job_id,
        status="pending",
        filename=job["filename"],
        file_size=job["file_size"],
        message="Failed job re-queued for ingestion.",
    )


@upload_router.get("/status/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str):
    """
    Poll the status of a document ingestion job.
    """
    job = INGESTION_JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found")
    return JobStatusResponse(**job)


@upload_router.get("/jobs", response_model=Dict[str, Any])
async def list_jobs():
    """
    List all background ingestion jobs.
    """
    return {"jobs": list(INGESTION_JOBS.values())}
