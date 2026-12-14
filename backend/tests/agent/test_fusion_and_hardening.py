"""
Unit tests for fusion math, RRF, reranker toggle, timeline date filtering,
upload validation, and retrieval-failure surfacing.
"""

from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from fastapi import HTTPException

from agent.fusion import (
    CrossEncoderReranker,
    decompose_query,
    fuse_vector_and_graph,
    min_max_normalize,
    reciprocal_rank_fusion,
)
from agent.graph_utils import GraphitiClient
from agent.models import RetrievalError
from agent.tools import perform_comprehensive_search
from agent.upload_router import validate_upload_file


def test_min_max_normalize():
    assert min_max_normalize([]) == []
    assert min_max_normalize([5.0, 5.0]) == [1.0, 1.0]
    assert min_max_normalize([0.0, 0.0]) == [0.0, 0.0]
    norm = min_max_normalize([2.0, 4.0, 6.0])
    assert norm == pytest.approx([0.0, 0.5, 1.0])


def test_fuse_vector_and_graph_alpha():
    vec = [
        {"chunk_id": "c1", "content": "OpenAI raised $6.6B", "score": 0.9},
        {"chunk_id": "c2", "content": "Anthropic raised $4B", "score": 0.3},
    ]
    graph = [
        {"uuid": "g1", "fact": "OpenAI partnered with Microsoft", "score": 1.0},
        {"uuid": "g2", "fact": "Google invested in Anthropic", "score": 0.2},
    ]
    # alpha=0.8 favors vector
    fused_vec = fuse_vector_and_graph(vec, graph, alpha=0.8)
    assert fused_vec[0]["id"] == "c1"
    assert fused_vec[0]["score"] == pytest.approx(0.8)

    # alpha=0.2 favors graph
    fused_graph = fuse_vector_and_graph(vec, graph, alpha=0.2)
    assert fused_graph[0]["id"] == "g1"
    assert fused_graph[0]["score"] == pytest.approx(0.8)


def test_reciprocal_rank_fusion():
    list_a = [{"id": "d1", "content": "A"}, {"id": "d2", "content": "B"}]
    list_b = [{"id": "d2", "content": "B"}, {"id": "d3", "content": "C"}]
    fused = reciprocal_rank_fusion([list_a, list_b], k=60)
    # d2 appears in both lists, so it should rank first
    assert fused[0]["id"] == "d2"
    assert fused[0]["rrf_score"] == pytest.approx(1.0 / 62 + 1.0 / 61)


def test_reranker_toggle_disabled():
    items = [{"id": "1", "content": "a"}, {"id": "2", "content": "b"}]
    reranker = CrossEncoderReranker(enabled=False)
    assert reranker.rerank("query", items) == items


def test_decompose_query():
    assert decompose_query("What is OpenAI?") == ["What is OpenAI?"]
    parts = decompose_query("Compare OpenAI and Anthropic")
    assert len(parts) >= 2


@pytest.mark.asyncio
async def test_timeline_date_filtering():
    client = GraphitiClient()
    client._initialized = True
    client.graphiti = SimpleNamespace(
        search=AsyncMock(
            return_value=[
                SimpleNamespace(
                    fact="Event 2022",
                    uuid="u1",
                    valid_at=datetime(2022, 5, 1),
                    invalid_at=None,
                ),
                SimpleNamespace(
                    fact="Event 2024",
                    uuid="u2",
                    valid_at=datetime(2024, 6, 1),
                    invalid_at=None,
                ),
            ]
        )
    )
    filtered = await client.get_entity_timeline(
        "OpenAI",
        start_date=datetime(2023, 1, 1),
        end_date=datetime(2024, 12, 31),
    )
    assert len(filtered) == 1
    assert filtered[0]["uuid"] == "u2"


def test_upload_validation():
    assert validate_upload_file("doc.md", "text/markdown", 1024) == ".md"
    with pytest.raises(HTTPException) as exc_ext:
        validate_upload_file("bad.exe", "application/octet-stream", 100)
    assert exc_ext.value.status_code == 400

    with pytest.raises(HTTPException) as exc_mime:
        validate_upload_file("doc.md", "application/x-msdownload", 100)
    assert exc_mime.value.status_code == 400

    with pytest.raises(HTTPException) as exc_size:
        validate_upload_file("doc.md", "text/markdown", 100 * 1024 * 1024)
    assert exc_size.value.status_code == 413


@pytest.mark.asyncio
async def test_retrieval_failure_surfaced():
    with (
        patch("agent.tools.vector_search_tool", side_effect=RetrievalError("vector", "db down")),
        patch("agent.tools.graph_search_tool", side_effect=RetrievalError("graph", "neo4j down")),
        patch("agent.tools.hybrid_search_tool", side_effect=RetrievalError("keyword_hybrid", "db down")),
    ):
        out = await perform_comprehensive_search("test query", mode="hybrid", decompose=False)
        assert out["total_results"] == 0
        assert len(out["errors"]) == 3
        assert all(e["error"] == "retrieval_failed" for e in out["errors"])
