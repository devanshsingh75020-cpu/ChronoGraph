# Hybrid Agentic RAG • Vector + Knowledge Graph Frontend

A responsive, production-ready React Single Page Application (SPA) serving as an interactive dashboard and visualizer for:
**[`Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-`](https://github.com/devanshsingh75020-cpu/Hybrid-Agentic-RAG-Vector-Knowledge-Graph-Integration-)**

---

## 🌟 System Overview & Architecture

The application connects and visualizes the three core pillars of modern Agentic RAG:
1. **Dense Vector Retrieval**: High-dimensional semantic embeddings, cosine similarity scoring, AST-aware code chunking, and token offset ranges.
2. **Knowledge Graph Traversal**: Sparse structural property graph modeled in Neo4j, multi-hop Cypher path generation, entity resolution, and dependency graph inspection.
3. **Autonomous Agentic Routing**: Dynamic query decomposition into sub-goals, parallel forked dispatch, and convex hybrid fusion reranking ($\alpha \cdot \text{Vector} + (1 - \alpha) \cdot \text{Graph}$).

```
[User Query] ──► [Query Planner / Sub-Goal Decomposition]
                       │
       ┌───────────────┴───────────────┐
       ▼                               ▼
[Vector Store: pgvector]        [Knowledge Graph: Neo4j]
  • HNSW Cosine Similarity      • Multi-Hop Cypher Traversal
  • Top-k Semantic Chunks       • Relational Entity Resolution
       │                               │
       └───────────────┬───────────────┘
                       ▼
       [Cross-Encoder Fusion Reranker]
         • Formula: S_fused = α·S_vec + (1-α)·S_graph
         • Reciprocal Rank Fusion (MRR)
                       ▼
        [Synthesized Response with Verified Citations]
```

---

## 🚀 Key Features

### 1. Dynamic Query & Agent Execution Console
- **Execution Mode Selection**:
  - `Hybrid Agentic Mode` (Auto-routing between dense vector and structural graph).
  - `Dense Vector Only` (Pure semantic cosine similarity retrieval).
  - `Knowledge Graph Traversal Only` (Multi-hop relational entity exploration).
- **Real-Time Step-by-Step Reasoning Trace**:
  - **Step 1**: Query Decomposition & Sub-goal generation (structured JSON goals).
  - **Step 2**: Parallel Retrieval (pgvector semantic search + Neo4j entity resolution).
  - **Step 3**: Graph Traversal (Parameterized Cypher query generation & hop count).
  - **Step 4**: Cross-Encoder Hybrid Reranking & Context Fusion.
  - **Step 5**: Final LLM Synthesis with strict grounded verification.
- **Rendered Response Panel**:
  - Formatted markdown synthesis.
  - Interactive **source citation badges** linking directly to specific vector chunks and graph entity nodes.

### 2. Interactive Knowledge Graph Visualizer
- Dynamic D3.js force-directed physics graph with drag, zoom, and pan capabilities.
- Glowing neon entity nodes categorized by type:
  - **Code** (Cyan: `#06B6D4`)
  - **Concept** (Purple: `#8B5CF6`)
  - **Document** (Emerald: `#10B981`)
  - **Organization** (Amber: `#F59E0B`)
  - **Person** (Rose: `#F43F5E`)
- Relational directional edges: `DEPENDS_ON`, `IMPORTS`, `EXTENDS`, `REFERENCES`, `MENTIONS`.
- Entity filter toggles, search-in-graph input, and a live entity attribute drawer displaying node degree, connected relations, filepath, lines, and hop count.

### 3. Dense Vector Embeddings & Chunk Inspector
- Switch between **Card Grid** and **Tabular View**.
- Visual cosine similarity score bars (0.0 to 1.0) with glowing color spectrums.
- Interactive similarity threshold slider ($\ge 0.50$ to $0.95$).
- Document source filter dropdown and text search.
- **Payload & Embedding Drawer**: Inspects 16-dimensional vector embedding slices with heatmaps, character offsets, token counts, and JSON payloads.

### 4. Hybrid Reranking & Telemetry Dashboard
- **Latency Breakdown**: Visual stacked timeline comparing Vector Search (pgvector) vs Graph Traversal (Neo4j) vs LLM Synthesis.
- **Telemetry Cards**: Precision@K, Mean Reciprocal Rank (MRR), and Token Consumption (Prompt vs Completion).
- **Dynamic $\alpha$ Fusion Slider**:
  $$\text{Score}_{\text{fused}} = \alpha \cdot \text{Vector} + (1 - \alpha) \cdot \text{Graph}$$
  Simulates live rank changes ($\Delta \text{Rank}$) and score adjustments in real time!
- **Edge-Case Resilience Bench**: Simulate Neo4j 504 timeouts, Postgres/pgvector connection timeout, GPU CUDA OOM 500, and Rate Limit 429 errors.

### 5. Pre-Loaded Benchmark Scenarios
- **Multi-Hop Structural Query**: *"Find all sub-modules that depend on the Graph Indexer and summarize their error handling."*
- **Semantic Vector Query**: *"Explain how vector embeddings are indexed during the ingestion pipeline."*
- **Hybrid Agentic Query**: *"Trace how the agent resolves conflicts when graph relationships contradict vector context."*

---

## 🛠️ Quickstart & Running the Application

### Option A: Zero-Install Instant Run (Python HTTP Server)
Because this application includes a self-contained single-page bundle (`index.html`), you can run it immediately without needing to install Node or build dependencies:

```bash
# Inside .
python -m http.server 3000
```
Open **`http://localhost:3000`** in any web browser!

---

### Option B: Node / Vite Dev Server
When running in an environment with Node.js:

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build production bundle
npm run build
```

---

## 🧪 Testing Suite

### 1. Unit & Component Tests (Vitest / React Testing Library)
Located in `tests/unit/`:
- `QueryConsole.test.tsx`: Tests execution mode buttons, query bar input, reasoning step rendering, and citation clicks.
- `KnowledgeGraph.test.tsx`: Tests entity filtering, node search, and entity attribute drawer rendering.
- `ChunkInspector.test.tsx`: Tests threshold slider filtering, card vs table toggles, and payload modal.
- `TelemetryDashboard.test.tsx`: Tests latency breakdown bar, alpha slider adjustment, and failure mode toggles.

Run tests:
```bash
npm run test
```

### 2. Integration Tests (Mock API Layer)
Located in `tests/integration/apiMock.test.ts`:
- Verifies mathematical alpha fusion formula: $S_{\text{fused}} = \alpha \cdot S_{\text{vector}} + (1 - \alpha) \cdot S_{\text{graph}}$.
- Validates 5-step sequential streaming trace.
- Confirms graceful fallback degradation to pure vector search when graph traversal times out.
- Verifies error throws for CUDA OOM (500) and Rate Limit (429).

### 3. End-to-End Tests (Playwright)
Located in `tests/e2e/playwright.spec.ts`:
- Simulates user submitting queries, verifying reasoning steps.
- Tests navigation to Knowledge Graph, entity search, and node inspection.
- Tests vector chunk threshold adjustment and metadata modal inspection.
- Tests dynamic hybrid fusion alpha weight adjustments and rank delta assertions.

Run E2E tests:
```bash
npm run test:e2e
```

---

## 🎨 Design System
- **Theme**: Dark Cyberpunk / Glassmorphism Slate
- **Palette**: Slate (`#0B0F17`, `#111827`, `#161F30`), Neon Cyan (`#06B6D4`), Emerald (`#10B981`), Violet Purple (`#8B5CF6`), Amber (`#F59E0B`), Rose (`#F43F5E`).
- **Typography**: Inter (UI elements) + JetBrains Mono (Code snippets, JSON payloads, Cypher queries, and token counters).
