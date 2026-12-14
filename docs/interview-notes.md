# Technical Interview Notes: Hybrid Agentic RAG

## 1. Two-Minute Elevator Pitch
"I built a production-grade **Hybrid Agentic RAG** system that integrates **PostgreSQL with pgvector** for dense semantic search and **Neo4j with Graphiti** for bi-temporal knowledge graph traversal, orchestrated by a **Pydantic AI** agent. 

Most traditional RAG pipelines fail when answering multi-hop relational queries—like tracing how packaging bottlenecks at TSMC constrain GPU delivery to Microsoft and throttle cloud AI revenues—or handling temporal transitions such as executive appointments. My system uses a Pydantic AI agent equipped with tool-calling capabilities to dynamically fork queries into semantic vector similarity and Cypher graph traversals, reranking candidates with a convex fusion formula ($S_{\text{fused}} = \alpha S_{\text{vector}} + (1-\alpha)S_{\text{graph}}$). It delivers streaming responses, reasoning traces, citations, and interactive telemetry through a real-time React dashboard with background PDF/document ingestion."

---

## 2. Key Interview Questions & Answers

### Q: What did you add versus the original upstream project?
- **Full-Stack Integration & Architecture Overhaul**:
  - Connected the decoupled React frontend to real FastAPI endpoints (`/chat/stream`, `/search/vector`, `/search/graph`, `/feedback`).
  - Added background file ingestion pipeline supporting PDF, Markdown, and TXT with asynchronous job status polling (`/documents/upload` and `/documents/status/{job_id}`).
  - Built middleware for query caching (TTL-based), sliding-window rate limiting, and per-request token/cost telemetry.
  - Implemented empirical RAGAS benchmark suite (`evaluation/run_ragas.py`) with 40 curated multi-hop and temporal ground-truth questions.
  - Containerized the entire four-tier stack with Docker and Docker Compose (`postgres/pgvector`, `neo4j`, `backend`, `frontend`).
  - Added CI workflow with Ruff linter, Mypy typing, and Vitest/Pytest testing.

### Q: Why did you choose Pydantic AI as your agent framework?
- **Deterministic Type Safety & Minimal Overhead**: Pydantic AI leverages standard Python dataclasses and Pydantic models for type-safe dependencies, clean dependency injection, and native structured outputs without heavy multi-layer abstractions or fragile prompt-wrapping chains.
- **Explicit Tool Execution**: Pydantic AI exposes a clean `RunContext` where the agent can call typed tools (`vector_search`, `graph_search`, `hybrid_search`) with native async execution.

### Q: How do you scale this architecture to millions of documents?
1. **PostgreSQL / pgvector Scaling**:
   - Replace standard sequential scans with **HNSW (Hierarchical Navigable Small World)** or **IVFFlat** vector indices with half-precision vectors (`halfvec` / `fp16`) to cut memory usage by 50%.
   - Partition tables by document domain, tenant, or date ranges.
2. **Neo4j / Graphiti Scaling**:
   - Create composite indices on `(Entity:name)` and `(Relation:valid_at)`.
   - Cluster Neo4j across Read Replicas and Core Leader instances.
3. **Caching & Asynchronous Ingestion**:
   - Deploy Redis for distributed query response caching and message queues (Celery/BullMQ) to process large batch uploads outside web request workers.

### Q: Where did the system fail during testing or evaluation?
1. **Single-Hop Factual Queries**: In simple lookups, graph traversals added latency and occasionally introduced unrelated peripheral nodes, reducing context precision compared to pure vector search.
2. **Dense Subgraph Hubs**: Nodes like "Nvidia" or "OpenAI" connect to hundreds of relationships; without strict degree penalties or hop limits, traversals returned too many candidate paths.
3. **Cold-Start Temporal Annotations**: Documents without explicit dates required heuristic extraction, leading to missing `valid_at` intervals.
