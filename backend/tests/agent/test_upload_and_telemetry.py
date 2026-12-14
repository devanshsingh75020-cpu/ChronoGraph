"""
Unit and integration tests for document upload, job status polling,
and telemetry/rate-limiting middleware.
"""

import io

from fastapi.testclient import TestClient

from agent.api import app
from agent.telemetry import CostTracker, query_cache

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "version" in data


def test_query_cache():
    query_cache.set("test_key", {"result": "sample"}, ttl=60)
    cached = query_cache.get("test_key")
    assert cached == {"result": "sample"}
    assert query_cache.get("non_existent_key") is None


def test_cost_tracker():
    # 1000 prompt tokens, 500 completion tokens
    cost = CostTracker.calculate_cost(prompt_tokens=1000, completion_tokens=500)
    assert cost > 0
    assert isinstance(cost, float)


def test_upload_document_text():
    file_content = b"This is a test research document about artificial intelligence."
    file = io.BytesIO(file_content)

    response = client.post(
        "/documents/upload",
        files={"file": ("test_doc.txt", file, "text/plain")}
    )
    assert response.status_code == 200
    data = response.json()
    assert "job_id" in data
    assert data["filename"] == "test_doc.txt"
    assert data["status"] in ["pending", "processing", "completed"]

    job_id = data["job_id"]
    # Check status polling
    status_resp = client.get(f"/documents/status/{job_id}")
    assert status_resp.status_code == 200
    status_data = status_resp.json()
    assert status_data["job_id"] == job_id
    assert status_data["filename"] == "test_doc.txt"


def test_upload_unsupported_file_type():
    file = io.BytesIO(b"binary exe content")
    response = client.post(
        "/documents/upload",
        files={"file": ("malicious.exe", file, "application/octet-stream")}
    )
    assert response.status_code == 400
    assert "Unsupported file extension" in response.json()["detail"]


def test_user_feedback():
    payload = {
        "query": "What are Nvidia's chips?",
        "rating": "positive",
        "timestamp": "2026-11-09T00:00:00"
    }
    response = client.post("/feedback", json=payload)
    assert response.status_code == 200
    assert response.json()["status"] == "success"
