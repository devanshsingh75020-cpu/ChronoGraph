# ChronoGraph — Hybrid Agentic RAG: Vector + Bi-Temporal Knowledge Graph

[![CI](https://github.com/devanshsingh75020-cpu/Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-/actions/workflows/ci.yml/badge.svg)](https://github.com/devanshsingh75020-cpu/Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/python-3.12-blue.svg)](https://www.python.org/downloads/release/python-3120/)
[![React 18](https://img.shields.io/badge/React-18-cyan.svg)](https://react.dev/)

> **Hybrid agentic RAG: pgvector semantic search + temporal Neo4j/Graphiti knowledge graph. Python, FastAPI, Pydantic AI, PostgreSQL, Neo4j, Graphiti, React.**

Copyright (c) 2026 Devansh Singh. Portions Copyright (c) 2025 Alejandro Candela.

---

## Architecture Overview

```mermaid
flowchart TD
    UI([React 18 + Vite Dashboard]) -->|SSE Stream /chat/stream| API[FastAPI Gateway]
    UI -->|Upload PDF / TXT / MD| IngestRouter[Document Ingestion Router]

    subgraph Storage Tier
        API -->|Vector Similarity| PG[(PostgreSQL + pgvector)]
        API -->|Cypher Traversal| Neo[(Neo4j + Graphiti)]
    end

    subgraph Agentic Orchestration
        API --> Agent[Pydantic AI Agent]
        Agent --> Tools[vector_search / graph_search / hybrid_search]
        Tools --> ConvexFusion[Convex Fusion: alpha*Vector + 1-alpha*Graph]
    end

    ConvexFusion --> Agent
    Agent --> UI
```

---

## Quick Start (5 Commands)

```bash
# 1. Clone repository
git clone https://github.com/devanshsingh75020-cpu/Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-.git
cd Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-

# 2. Configure environment
cp .env.example .env

# 3. Launch database cluster & services
docker compose up -d

# 4. Ingest knowledge base documents
python backend/cli.py ingest --dir backend/big_tech_docs

# 5. Open Dashboard in browser
# Frontend: http://localhost:3000
# Backend API Docs: http://localhost:8000/docs
```

---

## Accurate Tech Stack
- **AI Agent Framework**: Pydantic AI
- **API Framework**: FastAPI, Uvicorn, asyncpg
- **Vector Search Engine**: PostgreSQL with `pgvector`
- **Knowledge Graph**: Neo4j Community 5.20 with Graphiti (Bi-temporal property graph)
- **Frontend Dashboard**: React 18, TypeScript, Vite, Tailwind CSS, D3 force graph
- **Evaluation**: RAGAS (Faithfulness, Answer Relevancy, Context Precision, Context Recall)
- **DevOps**: Docker, Docker Compose, GitHub Actions CI

*(Stack verified: Native Pydantic AI agent with pgvector and Neo4j/Graphiti).*

---

## Features
1. **Agentic Tool Calling**: The Pydantic AI agent dynamically queries vector embeddings and graph paths based on query complexity.
2. **Bi-Temporal Reasoning**: Grounded reasoning across timeline states (`valid_at`, `invalid_at`).
3. **Interactive Dashboard**:
   - Live streaming responses from `/chat/stream`.
   - Real-time convex fusion slider (`alpha` from 0.0 to 1.0).
   - Knowledge Graph force-directed visualizer with company, person, product, and technology entity mapping.
   - Background document upload panel with live progress bar and status polling.
   - Telemetry dashboard with measured latency and token costs.
   - Command palette (`Ctrl+K`) and JSON trace export.
4. **Live & Demo Mode Toggle**: Seamlessly switches between live backend endpoints and offline sample data.

---

## Evaluation Results

Evaluation run over 40 curated ground-truth questions in `evaluation/questions.jsonl`.

| Retrieval Mode | Alpha ($\alpha$) | Faithfulness | Answer Relevancy | Context Precision | Context Recall | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Vector-Only** | 1.00 | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | **NOT YET RUN** |
| **Graph-Only** | 0.00 | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | **NOT YET RUN** |
| **Hybrid (Balanced)** | 0.60 | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | *TODO: Run eval* | **NOT YET RUN** |

*To run the evaluation yourself, see [`evaluation/report.md`](evaluation/report.md).*

---

## What I Added (Verified Differences vs Upstream)
- **Frontend Live Integration**: Integrated streaming SSE fetch to `/chat/stream`, connected `/search/graph` and `/search/vector`, added sample fallback toggle, command palette, and JSON export.
- **Background File Ingestion**: Built `/documents/upload` supporting PDF, TXT, and Markdown with background tasks and job status polling (`/documents/status/{job_id}`).
- **Document Upload UI Panel**: Integrated drag-and-drop / file selection component with live progress tracking directly on the dashboard.
- **Production Middleware**: Implemented sliding-window rate limiting, TTL query caching, user feedback logging (`/feedback`), and per-request token/cost telemetry.
- **RAGAS Benchmark Suite**: Created `evaluation/questions.jsonl` (40 questions labeled simple, multi-hop, temporal) and `evaluation/run_ragas.py`.
- **DevOps**: Dockerfiles, Docker Compose, GitHub Actions CI workflow, and Makefile targets.

---

## Credits & License
- **Owner**: Devansh Singh
- Upstream agentic design inspiration: Alejandro Candela (MIT License retained in [LICENSE](LICENSE)).
- See [CREDITS.md](CREDITS.md) for full attribution.


---

## Architecture Overview (Updated)

```mermaid
flowchart LR
    UI["React + Vite UI (alpha slider & mode)"] --> API["FastAPI (/chat/stream, /search/hybrid)"]
    API --> Agent["Pydantic AI Agent + Query Decomposer"]
    Agent --> Vec["pgvector (HNSW + GIN tsvector)"]
    Agent --> Graph["Neo4j / Graphiti (Temporal KG)"]
    Vec --> Fusion["Min-Max Fusion: alpha*S_vec + (1-alpha)*S_graph"]
    Graph --> Fusion
    Fusion --> RRF["RRF with keyword_hybrid"]
    RRF --> Rerank["Optional Cross-Encoder Reranker"]
```

## Evaluation Status

- Ablation runner: `evaluation/run_ragas.py`
- Results directory: `evaluation/results/*.json`
- Report: `evaluation/report.md`
- Current status: **NOT YET RUN** (requires live `OPENAI_API_KEY`, PostgreSQL, and Neo4j).

## Limitations

- **Live DB / LLM dependency**: Full end-to-end RAGAS evaluation and `/health` DB checks require running PostgreSQL (with `pgvector`) and Neo4j instances plus an `OPENAI_API_KEY`.
- **Cross-encoder reranker**: Disabled by default (`ENABLE_RERANKER=false`); enabling it downloads/loads `BAAI/bge-reranker-base` via `sentence-transformers`.
- **Attribution**: See `CREDITS.md` and `LICENSE` for upstream attribution.
