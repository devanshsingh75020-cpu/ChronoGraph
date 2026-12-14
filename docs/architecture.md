# System Architecture & Technical Design Decisions

```mermaid
flowchart TD
    User([User / React Dashboard]) -->|SSE Stream /chat/stream| API[FastAPI Gateway]
    User -->|Upload PDF / TXT / MD| Upload[Document Ingestion Router]
    
    subgraph Ingestion Pipeline
        Upload -->|Text Extractor| Chunker[Semantic AST Chunker]
        Chunker -->|Dense Embeddings| Embedder[OpenAI / FastEmbed]
        Chunker -->|Temporal Triples| Graphiti[Graphiti Builder]
    end

    subgraph Storage Tier
        Embedder -->|Store Vector & Metadata| PG[(PostgreSQL + pgvector)]
        Graphiti -->|Bi-temporal Subgraphs| Neo4j[(Neo4j Graph Database)]
    end

    subgraph Agentic Orchestration [Pydantic AI Agent]
        API --> Agent[Query Planner Agent]
        Agent -->|Tool: vector_search| PG
        Agent -->|Tool: graph_search| Neo4j
        Agent -->|Tool: hybrid_search| Fusion[Convex Interpolation & Fusion]
    end

    Fusion --> Agent
    Agent -->|Structured Reasoning Steps & Delta Stream| API
```

---

## Technical Design Decisions

### 1. Why Hybrid RAG (pgvector + Neo4j Graphiti)?
Dense vector search retrieves syntactically and semantically similar document passages but fails on **multi-hop relationship traversal** (e.g., *"How do TSMC's packaging bottlenecks throttle cloud AI revenues across hyperscalers?"*) and **temporal validity** (e.g., *"Who was leading Microsoft AI prior to Mustafa Suleyman's appointment?"*). 

Conversely, pure knowledge graphs excel at entity relationships but miss dense unstructured prose explanations and qualitative nuances. By combining pgvector with Neo4j/Graphiti, the agent grounds qualitative context with verified relational facts.

### 2. Why a Temporal Knowledge Graph (Graphiti)?
Corporate AI ecosystems change rapidly—alliances form, leadership transitions occur, and model licensing agreements shift. Graphiti maintains **bi-temporal property graphs**:
- `valid_at`: The real-world historical timestamp of an event or deal.
- `invalid_at`: When a fact was superseded or dissolved.
- `created_at`: The system ingestion timestamp.

This prevents hallucinating stale corporate facts when answering time-sensitive prompts.

### 3. Why Convex Interpolation for Fusion?
$$S_{\text{hybrid}} = \alpha \cdot S_{\text{vector}} + (1 - \alpha) \cdot S_{\text{graph}}$$
- Dynamically tuning $\alpha \in [0, 1]$ allows users and the agent to adapt the retrieval strategy:
  - Factual prose lookups benefit from higher $\alpha$ ($0.7 - 0.8$).
  - Complex supply chain and executive multi-hop queries benefit from lower $\alpha$ ($0.3 - 0.4$).
  - Balanced queries optimize around $\alpha = 0.6$.
