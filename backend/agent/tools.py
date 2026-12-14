"""
Tools for the Pydantic AI agent.
"""

import asyncio
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from pydantic import BaseModel, Field

from .db_utils import (
    get_document,
    get_document_chunks,
    hybrid_search,
    list_documents,
    vector_search,
)
from .graph_utils import get_entity_relationships, graph_client, search_knowledge_graph
from .models import ChunkResult, DocumentMetadata, GraphSearchResult, RetrievalError
from .fusion import (
    CrossEncoderReranker,
    decompose_query,
    fuse_vector_and_graph,
    reciprocal_rank_fusion,
)
from .providers import get_embedding_client, get_embedding_model

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

# Initialize embedding client with flexible provider
embedding_client = get_embedding_client()
EMBEDDING_MODEL = get_embedding_model()


async def generate_embedding(text: str) -> List[float]:
    """
    Generate embedding for text using OpenAI.
    
    Args:
        text: Text to embed
    
    Returns:
        Embedding vector
    """
    try:
        response = await embedding_client.embeddings.create(
            model=EMBEDDING_MODEL,
            input=text
        )
        emb = response.data[0].embedding
        return emb[:1536] if len(emb) > 1536 else emb
    except Exception as e:
        logger.error(f"Failed to generate embedding: {e}")
        raise


# Tool Input Models
class VectorSearchInput(BaseModel):
    """Input for vector search tool."""
    query: str = Field(..., description="Search query")
    limit: int = Field(default=10, description="Maximum number of results")


class GraphSearchInput(BaseModel):
    """Input for graph search tool."""
    query: str = Field(..., description="Search query")


class HybridSearchInput(BaseModel):
    """Input for hybrid search tool."""
    query: str = Field(..., description="Search query")
    limit: int = Field(default=10, description="Maximum number of results")
    text_weight: float = Field(default=0.3, description="Weight for text similarity (0-1)")


class DocumentInput(BaseModel):
    """Input for document retrieval."""
    document_id: str = Field(..., description="Document ID to retrieve")


class DocumentListInput(BaseModel):
    """Input for listing documents."""
    limit: int = Field(default=20, description="Maximum number of documents")
    offset: int = Field(default=0, description="Number of documents to skip")


class EntityRelationshipInput(BaseModel):
    """Input for entity relationship query."""
    entity_name: str = Field(..., description="Name of the entity")
    depth: int = Field(default=2, description="Maximum traversal depth")


class EntityTimelineInput(BaseModel):
    """Input for entity timeline query."""
    entity_name: str = Field(..., description="Name of the entity")
    start_date: Optional[str] = Field(None, description="Start date (ISO format)")
    end_date: Optional[str] = Field(None, description="End date (ISO format)")


# Tool Implementation Functions
async def vector_search_tool(input_data: VectorSearchInput) -> List[ChunkResult]:
    """
    Perform vector similarity search.
    
    Args:
        input_data: Search parameters
    
    Returns:
        List of matching chunks
    """
    try:
        # Generate embedding for the query
        embedding = await generate_embedding(input_data.query)

        # Perform vector search
        results = await vector_search(
            embedding=embedding,
            limit=input_data.limit
        )

        # Convert to ChunkResult models
        return [
            ChunkResult(
                chunk_id=str(r["chunk_id"]),
                document_id=str(r["document_id"]),
                content=r["content"],
                score=r["similarity"],
                metadata=r["metadata"],
                document_title=r["document_title"],
                document_source=r["document_source"]
            )
            for r in results
        ]

    except RetrievalError:
        raise
    except Exception as e:
        logger.error(f"Vector search failed: {e}")
        raise RetrievalError("vector", str(e)) from e


async def graph_search_tool(input_data: GraphSearchInput) -> List[GraphSearchResult]:
    """
    Search the knowledge graph.
    
    Args:
        input_data: Search parameters
    
    Returns:
        List of graph search results
    """
    try:
        results = await search_knowledge_graph(
            query=input_data.query
        )

        # Convert to GraphSearchResult models
        return [
            GraphSearchResult(
                fact=r["fact"],
                uuid=r["uuid"],
                valid_at=r.get("valid_at"),
                invalid_at=r.get("invalid_at"),
                source_node_uuid=r.get("source_node_uuid")
            )
            for r in results
        ]

    except RetrievalError:
        raise
    except Exception as e:
        logger.error(f"Graph search failed: {e}")
        raise RetrievalError("graph", str(e)) from e


async def hybrid_search_tool(input_data: HybridSearchInput) -> List[ChunkResult]:
    """
    Perform hybrid search (vector + keyword).
    
    Args:
        input_data: Search parameters
    
    Returns:
        List of matching chunks
    """
    try:
        # Generate embedding for the query
        embedding = await generate_embedding(input_data.query)

        # Perform hybrid search
        results = await hybrid_search(
            embedding=embedding,
            query_text=input_data.query,
            limit=input_data.limit,
            text_weight=input_data.text_weight
        )

        # Convert to ChunkResult models
        return [
            ChunkResult(
                chunk_id=str(r["chunk_id"]),
                document_id=str(r["document_id"]),
                content=r["content"],
                score=r["combined_score"],
                metadata=r["metadata"],
                document_title=r["document_title"],
                document_source=r["document_source"]
            )
            for r in results
        ]

    except RetrievalError:
        raise
    except Exception as e:
        logger.error(f"Hybrid search failed: {e}")
        raise RetrievalError("keyword_hybrid", str(e)) from e


async def get_document_tool(input_data: DocumentInput) -> Optional[Dict[str, Any]]:
    """
    Retrieve a complete document.
    
    Args:
        input_data: Document retrieval parameters
    
    Returns:
        Document data or None
    """
    try:
        document = await get_document(input_data.document_id)

        if document:
            # Also get all chunks for the document
            chunks = await get_document_chunks(input_data.document_id)
            document["chunks"] = chunks

        return document

    except Exception as e:
        logger.error(f"Document retrieval failed: {e}")
        return None


async def list_documents_tool(input_data: DocumentListInput) -> List[DocumentMetadata]:
    """
    List available documents.
    
    Args:
        input_data: Listing parameters
    
    Returns:
        List of document metadata
    """
    try:
        documents = await list_documents(
            limit=input_data.limit,
            offset=input_data.offset
        )

        # Convert to DocumentMetadata models
        return [
            DocumentMetadata(
                id=d["id"],
                title=d["title"],
                source=d["source"],
                metadata=d["metadata"],
                created_at=datetime.fromisoformat(d["created_at"]),
                updated_at=datetime.fromisoformat(d["updated_at"]),
                chunk_count=d.get("chunk_count")
            )
            for d in documents
        ]

    except Exception as e:
        logger.error(f"Document listing failed: {e}")
        return []


async def get_entity_relationships_tool(input_data: EntityRelationshipInput) -> Dict[str, Any]:
    """
    Get relationships for an entity.
    
    Args:
        input_data: Entity relationship parameters
    
    Returns:
        Entity relationships
    """
    try:
        return await get_entity_relationships(
            entity=input_data.entity_name,
            depth=input_data.depth
        )

    except Exception as e:
        logger.error(f"Entity relationship query failed: {e}")
        return {
            "central_entity": input_data.entity_name,
            "related_entities": [],
            "relationships": [],
            "depth": input_data.depth,
            "error": str(e)
        }


async def get_entity_timeline_tool(input_data: EntityTimelineInput) -> List[Dict[str, Any]]:
    """
    Get timeline of facts for an entity.
    
    Args:
        input_data: Timeline query parameters
    
    Returns:
        Timeline of facts
    """
    try:
        # Parse dates if provided
        start_date = None
        end_date = None

        if input_data.start_date:
            start_date = datetime.fromisoformat(input_data.start_date)
        if input_data.end_date:
            end_date = datetime.fromisoformat(input_data.end_date)

        # Get timeline from graph
        timeline = await graph_client.get_entity_timeline(
            entity_name=input_data.entity_name,
            start_date=start_date,
            end_date=end_date
        )

        return timeline

    except RetrievalError:
        raise
    except Exception as e:
        logger.error(f"Entity timeline query failed: {e}")
        raise RetrievalError("timeline", str(e)) from e


# Combined search function for agent use
async def perform_comprehensive_search(
    query: str,
    use_vector: bool = True,
    use_graph: bool = True,
    limit: int = 10,
    mode: str = "hybrid",
    alpha: float = 0.5,
    use_keyword_hybrid: bool = True,
    rerank: Optional[bool] = None,
    decompose: bool = True,
) -> Dict[str, Any]:
    """
    Perform a comprehensive search with parallel vector + graph retrieval,
    min-max score normalization, linear fusion S = alpha*S_vector + (1-alpha)*S_graph,
    optional keyword_hybrid step fused via RRF, and optional cross-encoder reranking.
    """
    import os

    sub_queries = decompose_query(query) if decompose else [query]
    if not sub_queries:
        sub_queries = [query]

    effective_vector = use_vector and mode in ("vector", "hybrid")
    effective_graph = use_graph and mode in ("graph", "hybrid")
    effective_kw = use_keyword_hybrid and mode in ("vector", "hybrid")

    vector_items: List[Dict[str, Any]] = []
    graph_items: List[Dict[str, Any]] = []
    kw_items: List[Dict[str, Any]] = []
    errors: List[Dict[str, str]] = []

    for sq in sub_queries:
        tasks: List[Any] = []
        task_labels: List[str] = []

        if effective_vector:
            tasks.append(vector_search_tool(VectorSearchInput(query=sq, limit=limit)))
            task_labels.append("vector")
        if effective_graph:
            tasks.append(graph_search_tool(GraphSearchInput(query=sq)))
            task_labels.append("graph")
        if effective_kw:
            tasks.append(hybrid_search_tool(HybridSearchInput(query=sq, limit=limit)))
            task_labels.append("keyword_hybrid")

        if not tasks:
            continue

        gathered = await asyncio.gather(*tasks, return_exceptions=True)
        for label, res in zip(task_labels, gathered):
            if isinstance(res, BaseException):
                errors.append({"source": label, "error": "retrieval_failed", "detail": str(res)})
                continue
            if label == "vector":
                vector_items.extend(r.model_dump() for r in res)
            elif label == "graph":
                graph_items.extend(r.model_dump() for r in res)
            elif label == "keyword_hybrid":
                kw_items.extend(r.model_dump() for r in res)

    fused = fuse_vector_and_graph(vector_items, graph_items, alpha=alpha)
    if kw_items:
        fused = reciprocal_rank_fusion([fused, kw_items])

    enable_rerank = (
        rerank
        if rerank is not None
        else os.getenv("ENABLE_RERANKER", "false").lower() == "true"
    )
    if enable_rerank and fused:
        reranker = CrossEncoderReranker(
            enabled=True,
            model_name=os.getenv("RERANKER_MODEL", "BAAI/bge-reranker-base"),
        )
        fused = reranker.rerank(query, fused, top_k=limit)
    else:
        fused = fused[:limit]

    return {
        "query": query,
        "sub_queries": sub_queries,
        "mode": mode,
        "alpha": alpha,
        "vector_results": vector_items,
        "graph_results": graph_items,
        "keyword_hybrid_results": kw_items,
        "fused_results": fused,
        "errors": errors,
        "total_results": len(fused),
    }
