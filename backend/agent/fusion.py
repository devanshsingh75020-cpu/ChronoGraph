"""
Fusion, Reciprocal Rank Fusion (RRF), cross-encoder reranking, and query decomposition.
"""

import logging
import re
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


def min_max_normalize(scores: List[float]) -> List[float]:
    """Normalize a list of scores to [0.0, 1.0] using min-max scaling."""
    if not scores:
        return []
    min_s = min(scores)
    max_s = max(scores)
    if max_s == min_s:
        return [1.0 if max_s > 0 else 0.0 for _ in scores]
    span = max_s - min_s
    return [(s - min_s) / span for s in scores]


def fuse_vector_and_graph(
    vector_results: List[Dict[str, Any]],
    graph_results: List[Dict[str, Any]],
    alpha: float = 0.5,
) -> List[Dict[str, Any]]:
    """
    Fuse vector and graph results using min-max normalization and linear combination:
        S = alpha * S_vector + (1 - alpha) * S_graph
    """
    alpha = max(0.0, min(1.0, alpha))

    vec_raw = [float(r.get("score", 0.0)) for r in vector_results]
    vec_norm = min_max_normalize(vec_raw)

    graph_raw = [
        float(r["score"]) if "score" in r and r["score"] is not None else 1.0 / (i + 1)
        for i, r in enumerate(graph_results)
    ]
    graph_norm = min_max_normalize(graph_raw)

    fused: Dict[str, Dict[str, Any]] = {}

    for item, s_vec in zip(vector_results, vec_norm):
        item_id = str(item.get("chunk_id") or item.get("id") or hash(item.get("content", "")))
        entry = dict(item)
        entry["id"] = item_id
        entry["source_type"] = "vector"
        entry["vector_score"] = s_vec
        entry["graph_score"] = 0.0
        entry["score"] = alpha * s_vec
        fused[item_id] = entry

    for item, s_graph in zip(graph_results, graph_norm):
        item_id = str(item.get("uuid") or item.get("id") or hash(item.get("fact", "")))
        if item_id in fused:
            fused[item_id]["graph_score"] = s_graph
            fused[item_id]["score"] += (1.0 - alpha) * s_graph
            fused[item_id]["source_type"] = "hybrid"
        else:
            entry = dict(item)
            entry["id"] = item_id
            entry["source_type"] = "graph"
            entry["vector_score"] = 0.0
            entry["graph_score"] = s_graph
            entry["score"] = (1.0 - alpha) * s_graph
            fused[item_id] = entry

    return sorted(fused.values(), key=lambda x: x["score"], reverse=True)


def reciprocal_rank_fusion(
    ranked_lists: List[List[Dict[str, Any]]],
    k: int = 60,
    id_key: str = "id",
) -> List[Dict[str, Any]]:
    """
    Combine multiple ranked result lists using Reciprocal Rank Fusion (RRF):
        RRF(d) = sum_i 1 / (k + rank_i(d))
    """
    scores: Dict[str, float] = {}
    items: Dict[str, Dict[str, Any]] = {}

    for rlist in ranked_lists:
        for rank, item in enumerate(rlist, start=1):
            doc_id = str(
                item.get(id_key)
                or item.get("chunk_id")
                or item.get("uuid")
                or hash(item.get("content") or item.get("fact") or "")
            )
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (k + rank)
            if doc_id not in items:
                items[doc_id] = dict(item)

    merged = []
    for doc_id, rrf_score in sorted(scores.items(), key=lambda kv: kv[1], reverse=True):
        entry = items[doc_id]
        entry["rrf_score"] = rrf_score
        entry["score"] = rrf_score
        merged.append(entry)
    return merged


class CrossEncoderReranker:
    """Config-toggleable cross-encoder reranker with graceful fallback."""

    def __init__(self, enabled: bool = False, model_name: str = "BAAI/bge-reranker-base"):
        self.enabled = enabled
        self.model_name = model_name
        self._model: Optional[Any] = None

    def _load_model(self) -> Optional[Any]:
        if self._model is not None:
            return self._model
        try:
            from sentence_transformers import CrossEncoder

            self._model = CrossEncoder(self.model_name)
            return self._model
        except Exception as e:
            logger.warning(f"CrossEncoder model '{self.model_name}' unavailable: {e}")
            return None

    def rerank(
        self, query: str, results: List[Dict[str, Any]], top_k: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Rerank results by cross-encoder score if enabled, else return as-is."""
        if not self.enabled or not results:
            return results[:top_k] if top_k else results

        model = self._load_model()
        if model is None:
            return results[:top_k] if top_k else results

        pairs = [
            (query, str(r.get("content") or r.get("fact") or ""))
            for r in results
        ]
        try:
            ce_scores = model.predict(pairs)
            reranked = []
            for item, ce_score in zip(results, ce_scores):
                entry = dict(item)
                entry["rerank_score"] = float(ce_score)
                entry["score"] = float(ce_score)
                reranked.append(entry)
            reranked.sort(key=lambda x: x["rerank_score"], reverse=True)
            return reranked[:top_k] if top_k else reranked
        except Exception as e:
            logger.warning(f"CrossEncoder prediction failed, keeping original order: {e}")
            return results[:top_k] if top_k else results


def decompose_query(query: str) -> List[str]:
    """
    Decompose multi-hop or comparative queries into focused sub-queries.
    Returns [query] for simple single-hop queries.
    """
    cleaned = query.strip()
    if not cleaned:
        return []

    # Split on explicit comparative / multi-hop conjunctions
    parts = re.split(
        r"\s+(?:and|vs\.?|versus|compared to|as well as)\s+",
        cleaned,
        flags=re.IGNORECASE,
    )
    parts = [p.strip(" ?.") for p in parts if len(p.strip(" ?.")) > 3]
    if len(parts) > 1:
        return [cleaned] + parts
    return [cleaned]
