import {
  GraphNode,
  GraphEdge,
  VectorChunk,
  ReasoningStep,
  SourceCitation,
  TelemetryMetrics,
  ScenarioPreset,
  QueryResult
} from '../types/rag';

export const INITIAL_GRAPH_NODES: GraphNode[] = [
  {
    id: 'node-hybrid-agent',
    label: 'HybridAgent',
    type: 'Technology',
    degree: 7,
    hopDistance: 0,
    properties: {
      module: 'core.orchestrator',
      filepath: 'src/agent/hybrid_agent.py',
      lines: '45-210',
      summary: 'Main autonomous controller orchestrating query decomposition, parallel retrieval, and fusion reranking.',
      confidence: 0.98,
      category: 'Controller'
    }
  },
  {
    id: 'node-graph-retriever',
    label: 'GraphRetriever',
    type: 'Technology',
    degree: 6,
    hopDistance: 1,
    properties: {
      module: 'retrievers.graph',
      filepath: 'src/retrieval/graph_retriever.py',
      lines: '18-142',
      summary: 'Executes multi-hop Cypher/SPARQL traversal queries over Neo4j knowledge graph with beam pruning.',
      confidence: 0.95,
      category: 'Retriever'
    }
  },
  {
    id: 'node-vector-store',
    label: 'VectorStore',
    type: 'Technology',
    degree: 5,
    hopDistance: 1,
    properties: {
      module: 'retrievers.vector',
      filepath: 'src/retrieval/vector_store.py',
      lines: '24-118',
      summary: 'Manages HNSW dense vector index, embeddings cosine similarity search, and payload filtering.',
      confidence: 0.96,
      category: 'Storage'
    }
  },
  {
    id: 'node-fusion-reranker',
    label: 'FusionReranker',
    type: 'Technology',
    degree: 5,
    hopDistance: 1,
    properties: {
      module: 'reranking.fusion',
      filepath: 'src/rerank/fusion_reranker.py',
      lines: '30-165',
      summary: 'Cross-encoder scoring combining Reciprocal Rank Fusion (RRF) and dynamic alpha-weighted convex interpolation.',
      confidence: 0.94,
      category: 'Reranker'
    }
  },
  {
    id: 'node-query-planner',
    label: 'QueryPlanner',
    type: 'Technology',
    degree: 4,
    hopDistance: 2,
    properties: {
      module: 'planning.decomposer',
      filepath: 'src/agent/query_planner.py',
      lines: '12-88',
      summary: 'Decomposes complex user queries into discrete sub-goals targeting either relational hops or semantic clusters.',
      confidence: 0.92,
      category: 'Planner'
    }
  },
  {
    id: 'node-cypher-generator',
    label: 'CypherGenerator',
    type: 'Technology',
    degree: 3,
    hopDistance: 2,
    properties: {
      module: 'retrievers.graph.cypher',
      filepath: 'src/retrieval/cypher_generator.py',
      lines: '40-190',
      summary: 'Synthesizes safe parameterized Cypher queries from natural language entity-relationship requests.',
      confidence: 0.91,
      category: 'Generator'
    }
  },
  {
    id: 'node-chunking-pipeline',
    label: 'ChunkingPipeline',
    type: 'Technology',
    degree: 3,
    hopDistance: 2,
    properties: {
      module: 'ingestion.chunking',
      filepath: 'src/ingestion/chunker.py',
      lines: '15-95',
      summary: 'Recursive semantic chunker preserving AST boundaries and token overlaps for source code and documentation.',
      confidence: 0.89,
      category: 'Ingestion'
    }
  },
  {
    id: 'node-concept-rrf',
    label: 'Reciprocal Rank Fusion',
    type: 'Initiative',
    degree: 4,
    hopDistance: 2,
    properties: {
      module: 'theory.reranking',
      summary: 'Mathematical fusion metric combining rank positions: RRF_Score = sum(1 / (k + rank_i)).',
      confidence: 0.99,
      category: 'Algorithm'
    }
  },
  {
    id: 'node-concept-multi-hop',
    label: 'Multi-Hop Traversal',
    type: 'Initiative',
    degree: 5,
    hopDistance: 2,
    properties: {
      module: 'theory.graph',
      summary: 'Relational path exploration across 1 to N graph hops to infer non-local latent dependencies.',
      confidence: 0.97,
      category: 'Algorithm'
    }
  },
  {
    id: 'node-concept-conflict-res',
    label: 'Agentic Conflict Resolution',
    type: 'Initiative',
    degree: 3,
    hopDistance: 3,
    properties: {
      module: 'theory.agentic',
      summary: 'Deterministic arbiter rules when sparse graph facts contradict dense semantic probabilistic output.',
      confidence: 0.93,
      category: 'Logic'
    }
  },
  {
    id: 'node-doc-arch',
    label: 'Architecture_Spec.md',
    type: 'Product',
    degree: 4,
    hopDistance: 1,
    properties: {
      filepath: 'docs/ARCHITECTURE.md',
      summary: 'System architecture document detailing hybrid vector and knowledge graph pipeline.',
      author: 'devanshsingh75020',
      lines: '1-350',
      confidence: 0.98
    }
  },
  {
    id: 'node-doc-ingestion',
    label: 'Ingestion_Pipeline.md',
    type: 'Product',
    degree: 3,
    hopDistance: 2,
    properties: {
      filepath: 'docs/INGESTION.md',
      summary: 'Technical guide for document parsing, entity extraction via Spacy/LLM, and vector embedding indexing.',
      confidence: 0.95
    }
  },
  {
    id: 'node-doc-conflict-rfc',
    label: 'RFC_004_Conflict_Arbiter.md',
    type: 'Product',
    degree: 2,
    hopDistance: 3,
    properties: {
      filepath: 'docs/rfc/004_conflict_arbiter.md',
      summary: 'Formal specification for resolving contradictory assertions between KG predicates and vector embeddings.',
      confidence: 0.92
    }
  },
  {
    id: 'node-org-neo4j',
    label: 'Neo4j Graph Platform',
    type: 'Company',
    degree: 2,
    hopDistance: 2,
    properties: {
      category: 'Graph Database',
      summary: 'Enterprise labeled property graph backend hosting symbolic knowledge structures.',
      confidence: 0.99
    }
  },
  {
    id: 'node-store-pgvector',
    label: 'pgvector Semantic Store',
    type: 'Company',
    degree: 2,
    hopDistance: 2,
    properties: {
      category: 'Vector Database',
      summary: 'High-performance vector search engine with payload filtering and HNSW indexing.',
      confidence: 0.99
    }
  },
  {
    id: 'node-person-devansh',
    label: 'Devansh Singh',
    type: 'Person',
    degree: 4,
    hopDistance: 2,
    properties: {
      author: 'devanshsingh75020-cpu',
      summary: 'Author and Architect of Hybrid Agentic RAG Vector-Knowledge-Graph Integration.',
      confidence: 1.0
    }
  }
];

export const INITIAL_GRAPH_EDGES: GraphEdge[] = [
  { id: 'e-1', source: 'node-hybrid-agent', target: 'node-query-planner', relationship: 'PARTNERED_WITH', weight: 0.95 },
  { id: 'e-2', source: 'node-hybrid-agent', target: 'node-graph-retriever', relationship: 'DEVELOPED', weight: 0.98 },
  { id: 'e-3', source: 'node-hybrid-agent', target: 'node-vector-store', relationship: 'DEVELOPED', weight: 0.98 },
  { id: 'e-4', source: 'node-hybrid-agent', target: 'node-fusion-reranker', relationship: 'DEVELOPED', weight: 0.94 },
  { id: 'e-5', source: 'node-graph-retriever', target: 'node-cypher-generator', relationship: 'PARTNERED_WITH', weight: 0.90 },
  { id: 'e-6', source: 'node-graph-retriever', target: 'node-concept-multi-hop', relationship: 'ANNOUNCED', weight: 0.88 },
  { id: 'e-7', source: 'node-graph-retriever', target: 'node-org-neo4j', relationship: 'DEVELOPED', weight: 0.95 },
  { id: 'e-8', source: 'node-vector-store', target: 'node-chunking-pipeline', relationship: 'DEVELOPED', weight: 0.85 },
  { id: 'e-9', source: 'node-vector-store', target: 'node-store-pgvector', relationship: 'DEVELOPED', weight: 0.96 },
  { id: 'e-10', source: 'node-fusion-reranker', target: 'node-concept-rrf', relationship: 'INVESTED_IN', weight: 0.92 },
  { id: 'e-11', source: 'node-hybrid-agent', target: 'node-concept-conflict-res', relationship: 'ANNOUNCED', weight: 0.87 },
  { id: 'e-12', source: 'node-hybrid-agent', target: 'node-doc-arch', relationship: 'COMPETES_WITH', weight: 0.90 },
  { id: 'e-13', source: 'node-chunking-pipeline', target: 'node-doc-ingestion', relationship: 'ANNOUNCED', weight: 0.89 },
  { id: 'e-14', source: 'node-concept-conflict-res', target: 'node-doc-conflict-rfc', relationship: 'ANNOUNCED', weight: 0.94 },
  { id: 'e-15', source: 'node-person-devansh', target: 'node-hybrid-agent', relationship: 'ANNOUNCED', weight: 1.0 },
  { id: 'e-16', source: 'node-person-devansh', target: 'node-doc-arch', relationship: 'COMPETES_WITH', weight: 0.95 },
  { id: 'e-17', source: 'node-query-planner', target: 'node-concept-multi-hop', relationship: 'ANNOUNCED', weight: 0.82 }
];

export const INITIAL_VECTOR_CHUNKS: VectorChunk[] = [
  {
    id: 'chunk-vec-01',
    docSource: 'src/retrieval/vector_store.py',
    content: `class VectorStore:\n    def __init__(self, client: asyncpg.Pool, collection_name: str = "rag_embeddings"):\n        self.client = client\n        self.collection_name = collection_name\n        self._ensure_collection_indexed()\n\n    def search_similarity(self, query_embedding: List[float], top_k: int = 10, threshold: float = 0.65) -> List[ScoredChunk]:\n        results = self.client.search(\n            collection_name=self.collection_name,\n            query_vector=query_embedding,\n            limit=top_k,\n            score_threshold=threshold\n        )\n        return [ScoredChunk.from_pgvector(row) for row in rows]`,
    similarityScore: 0.942,
    tokenCount: 168,
    offsetStart: 840,
    offsetEnd: 1420,
    embeddingDimensions: [0.0382, -0.0914, 0.1245, -0.0412, 0.0871, 0.0039, -0.1542, 0.0984, -0.0211, 0.1102, -0.0763, 0.0549, 0.0831, -0.0129, 0.0934, -0.0487],
    metadata: {
      section: 'VectorStore Class Implementation',
      model: 'text-embedding-3-large',
      updatedAt: '2025-03-01T14:22:10Z',
      hasCodeBlock: true,
      language: 'python'
    },
    graphRelevanceScore: 0.88,
    fusedScore: 0.917,
    rank: 1,
    preRank: 2
  },
  {
    id: 'chunk-vec-02',
    docSource: 'src/retrieval/graph_retriever.py',
    content: `class GraphRetriever:\n    def __init__(self, neo4j_driver: Neo4jDriver, max_hops: int = 3):\n        self.driver = neo4j_driver\n        self.max_hops = max_hops\n\n    def execute_multi_hop_traversal(self, root_entity: str, relationship_filter: Optional[List[str]] = None) -> SubGraph:\n        cypher_query = ("MATCH path = (root:Entity {name: $root})-[r*1..3]->(target:Entity) "\n                        "WHERE ALL(rel IN relationships(path) WHERE type(rel) IN $allowed_rels) "\n                        "RETURN path, length(path) AS hops ORDER BY hops ASC LIMIT 25")\n        return self.driver.run_query(cypher_query, {"root": root_entity, "allowed_rels": relationship_filter})`,
    similarityScore: 0.918,
    tokenCount: 194,
    offsetStart: 620,
    offsetEnd: 1280,
    embeddingDimensions: [-0.0124, 0.0742, 0.0918, -0.0315, 0.1412, -0.0882, 0.0419, -0.1104, 0.0628, 0.0319, -0.0941, 0.0782, 0.0451, -0.0632, 0.1084, -0.0221],
    metadata: {
      section: 'GraphRetriever Multi-Hop Implementation',
      model: 'text-embedding-3-large',
      updatedAt: '2025-03-01T15:40:00Z',
      hasCodeBlock: true,
      language: 'python'
    },
    graphRelevanceScore: 0.96,
    fusedScore: 0.935,
    rank: 2,
    preRank: 1
  },
  {
    id: 'chunk-vec-03',
    docSource: 'src/rerank/fusion_reranker.py',
    content: `def compute_hybrid_fusion_score(vector_score: float, graph_score: float, alpha: float = 0.6) -> float:\n    \"\"\"\n    Computes normalized convex hybrid score:\n    Score = (alpha * vector_score) + ((1 - alpha) * graph_score)\n    with fallback to reciprocal rank fusion when sparse scale diverges.\n    \"\"\"\n    clamped_alpha = max(0.0, min(1.0, alpha))\n    fused = (clamped_alpha * vector_score) + ((1.0 - clamped_alpha) * graph_score)\n    return round(fused, 4)`,
    similarityScore: 0.887,
    tokenCount: 132,
    offsetStart: 1100,
    offsetEnd: 1590,
    embeddingDimensions: [0.0512, -0.0419, 0.0884, 0.1192, -0.0215, 0.0642, -0.0721, 0.0945, -0.1023, 0.0441, 0.0312, -0.0671, 0.1241, -0.0418, 0.0821, -0.0551],
    metadata: {
      section: 'Hybrid Fusion Alpha Interpolation',
      model: 'text-embedding-3-large',
      updatedAt: '2025-03-02T09:15:30Z',
      hasCodeBlock: true,
      language: 'python'
    },
    graphRelevanceScore: 0.90,
    fusedScore: 0.892,
    rank: 3,
    preRank: 4
  },
  {
    id: 'chunk-vec-04',
    docSource: 'docs/ARCHITECTURE.md',
    content: `## Hybrid Agentic Orchestration Cycle\n\n1. **Decomposition:** The LLM QueryPlanner generates sub-goals.\n2. **Forked Retrieval:** A concurrent task triggers vector similarity in pgvector and entity resolution in Neo4j.\n3. **Graph Expansion:** For relational queries, Cypher traversals expand up to 3 hops.\n4. **Fusion Reranker:** Cross-encoders re-score candidates using alpha weighting.\n5. **Synthesis:** Context is synthesized with strict source citations.`,
    similarityScore: 0.865,
    tokenCount: 145,
    offsetStart: 250,
    offsetEnd: 780,
    embeddingDimensions: [0.0215, 0.0341, -0.0521, 0.0812, 0.1142, -0.0415, 0.0921, -0.0319, 0.0745, -0.0612, 0.0841, 0.0124, -0.0912, 0.0419, 0.0652, -0.0314],
    metadata: {
      section: 'Architecture Cycle Steps',
      model: 'text-embedding-3-large',
      updatedAt: '2025-02-28T18:00:00Z',
      hasCodeBlock: false,
      language: 'markdown'
    },
    graphRelevanceScore: 0.85,
    fusedScore: 0.859,
    rank: 4,
    preRank: 3
  },
  {
    id: 'chunk-vec-05',
    docSource: 'docs/rfc/004_conflict_arbiter.md',
    content: `### Conflict Resolution Protocol\n\nWhen a retrieved vector chunk asserts a proposition P and the symbolic Knowledge Graph specifies not(P):\n1. Check the provenance timestamp of the vector chunk against the KG edge updated timestamp.\n2. In symbolic architectural invariants (e.g., dependency direction), Knowledge Graph predicates hold absolute priority.\n3. The synthesis LLM receives an explicit conflict mitigation prompt highlighting the divergence.`,
    similarityScore: 0.834,
    tokenCount: 156,
    offsetStart: 420,
    offsetEnd: 990,
    embeddingDimensions: [-0.0412, 0.0618, 0.0214, -0.0915, 0.0841, 0.0512, -0.1124, 0.0741, -0.0319, 0.0894, 0.0128, -0.0712, 0.0954, -0.0481, 0.0384, -0.0814],
    metadata: {
      section: 'Conflict Resolution Arbiter Rules',
      model: 'text-embedding-3-large',
      updatedAt: '2025-03-03T11:20:00Z',
      hasCodeBlock: false,
      language: 'markdown'
    },
    graphRelevanceScore: 0.94,
    fusedScore: 0.876,
    rank: 5,
    preRank: 6
  },
  {
    id: 'chunk-vec-06',
    docSource: 'src/ingestion/chunker.py',
    content: `class SemanticASTChunker:\n    def chunk_code_file(self, source_code: str, language: str) -> List[CodeChunk]:\n        tree = self.parser.parse(bytes(source_code, "utf8"))\n        chunks = []\n        for node in tree.root_node.children:\n            if node.type in ("function_definition", "class_definition"):\n                chunks.append(CodeChunk(\n                    content=source_code[node.start_byte:node.end_byte],\n                    start_line=node.start_point[0],\n                    end_line=node.end_point[0]\n                ))\n        return chunks`,
    similarityScore: 0.781,
    tokenCount: 162,
    offsetStart: 180,
    offsetEnd: 740,
    embeddingDimensions: [0.0114, -0.0312, 0.0784, 0.0419, -0.0615, 0.0894, -0.0418, 0.0215, 0.0632, -0.0741, 0.0512, 0.0384, -0.0219, 0.0714, -0.0815, 0.0412],
    metadata: {
      section: 'Tree-Sitter AST Chunking Implementation',
      model: 'text-embedding-3-large',
      updatedAt: '2025-02-27T16:30:00Z',
      hasCodeBlock: true,
      language: 'python'
    },
    graphRelevanceScore: 0.72,
    fusedScore: 0.757,
    rank: 6,
    preRank: 5
  }
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'scenario-multi-hop',
    title: 'Multi-Hop Structural Query',
    category: 'multi-hop',
    query: 'Find all sub-modules that depend on the Graph Indexer and summarize their error handling.',
    recommendedMode: 'hybrid',
    description: 'Traverses knowledge graph relational hops to identify downstream dependencies and retrieves vector chunks for exception handling policies.',
    expectedLatencyMs: 310
  },
  {
    id: 'scenario-semantic-vector',
    title: 'Semantic Vector Ingestion Query',
    category: 'semantic',
    query: 'Explain how vector embeddings are indexed during the ingestion pipeline.',
    recommendedMode: 'vector',
    description: 'Searches dense vector embeddings to locate AST chunking and pgvector collection setup routines.',
    expectedLatencyMs: 145
  },
  {
    id: 'scenario-hybrid-conflict',
    title: 'Hybrid Conflict Resolution Query',
    category: 'agentic-conflict',
    query: 'Trace how the agent resolves conflicts when graph relationships contradict vector context.',
    recommendedMode: 'hybrid',
    description: 'Simulates the agent routing arbitration between sparse Neo4j predicates and probabilistic dense vector embeddings.',
    expectedLatencyMs: 340
  },
  {
    id: 'scenario-cyclic-deps',
    title: 'Cyclic Architecture Traversal',
    category: 'cyclic',
    query: 'Analyze cyclic dependencies and architectural coupling between GraphRetriever and VectorStore.',
    recommendedMode: 'graph',
    description: 'Performs deep relational path search looking for cyclical DEPENDS_ON and IMPORTS relations.',
    expectedLatencyMs: 220
  },
  {
    id: 'scenario-hallucination-verify',
    title: 'Factuality & Hallucination Check',
    category: 'hallucination',
    query: 'Cross-validate retrieved code chunks against knowledge graph entity definitions to verify factual accuracy.',
    recommendedMode: 'hybrid',
    description: 'Verifies dense retrieval claims against deterministic structural nodes in the knowledge graph.',
    expectedLatencyMs: 295
  }
];

export const DEFAULT_QUERY_RESULTS: Record<string, QueryResult> = {
  'Find all sub-modules that depend on the Graph Indexer and summarize their error handling.': {
    query: 'Find all sub-modules that depend on the Graph Indexer and summarize their error handling.',
    mode: 'hybrid',
    answer: `Based on the combined traversal of the **Knowledge Graph** and **Semantic Vector Chunks**:

1. **Downstream Dependent Modules**:
   - \`HybridAgent\` ([\`src/agent/hybrid_agent.py\`](file:///src/agent/hybrid_agent.py#L45-L210)): Direct parent orchestrator that depends on \`GraphRetriever\` for executing symbolic path queries.
   - \`CypherGenerator\` ([\`src/retrieval/cypher_generator.py\`](file:///src/retrieval/cypher_generator.py#L40-L190)): Converts structured AST sub-goals into executable Cypher clauses.
   - \`FusionReranker\` ([\`src/rerank/fusion_reranker.py\`](file:///src/rerank/fusion_reranker.py#L30-L165)): Receives graph hop relevance scores alongside dense vector cosine similarity.

2. **Error Handling Architecture**:
   - **Graph Traversal Timeouts**: When Neo4j Cypher queries exceed 250ms, the retriever gracefully degrades by falling back to 1-hop cached subgraphs.
   - **Beam Pruning Recovery**: If a multi-hop traversal encounters cyclic loops or disconnected subgraphs, an empty subgraph is returned with an \`IS_DEGRADED=True\` telemetry flag, permitting the \`FusionReranker\` to rely purely on the vector stream ($\alpha = 1.0$).
   - **Entity Resolution Fallback**: Unrecognized entity tokens trigger fuzzy string matching in the schema catalog before raising a \`GraphEntityNotFoundException\`.`,
    reasoningSteps: [
      {
        id: 1,
        title: 'Step 1: Query Decomposition & Sub-goal generation',
        category: 'plan',
        status: 'completed',
        durationMs: 42,
        description: 'Analyzed user query intent. Decomposed into structural dependency goal (Graph) and error-handling policy search (Vector).',
        queryLanguage: 'json',
        codeSnippet: `{\n  "primary_entity": "GraphRetriever",\n  "sub_goals": [\n    {\n      "id": "SG-1",\n      "target": "DEPENDS_ON",\n      "engine": "KnowledgeGraph",\n      "hops": 2\n    },\n    {\n      "id": "SG-2",\n      "target": "error_handling_policy",\n      "engine": "VectorStore",\n      "top_k": 5\n    }\n  ],\n  "routing_strategy": "PARALLEL_HYBRID"\n}`,
        metricsSummary: 'Generated 2 sub-goals in 42ms'
      },
      {
        id: 2,
        title: 'Step 2: Parallel Retrieval (Vector similarity + Graph entity resolution)',
        category: 'retrieve',
        status: 'completed',
        durationMs: 78,
        description: 'Dispatched simultaneous requests: pgvector cosine similarity search and Neo4j entity resolver for GraphRetriever.',
        queryLanguage: 'text',
        codeSnippet: `[VectorStore] Searching 1536-dim collection 'rag_embeddings' -> 6 candidates found (min score: 0.781)\n[GraphResolver] Resolved root entity: 'node-graph-retriever' (confidence: 0.98)`,
        metricsSummary: 'Resolved 1 root node, 6 vector chunks'
      },
      {
        id: 3,
        title: 'Step 3: Graph Traversal (Cypher query & hop count execution)',
        category: 'graph',
        status: 'completed',
        durationMs: 95,
        description: 'Executed parameterized Cypher traversal across 2 hops to discover dependent modules and imports.',
        queryLanguage: 'cypher',
        codeSnippet: `MATCH path = (sub:Entity)-[rel:DEPENDS_ON|IMPORTS]->(indexer:Entity {name: "GraphRetriever"})\nRETURN sub.name AS module, type(rel) AS relationship, length(path) AS hop_count\nORDER BY hop_count ASC LIMIT 20;`,
        metricsSummary: 'Found 4 nodes, 5 edges across 2 hops in 95ms'
      },
      {
        id: 4,
        title: 'Step 4: Cross-Encoder Hybrid Reranking & Context Fusion',
        category: 'rerank',
        status: 'completed',
        durationMs: 55,
        description: 'Applied dynamic alpha weighting (alpha = 0.60 Vector + 0.40 Graph). Reranked candidates via Cross-Encoder.',
        queryLanguage: 'text',
        codeSnippet: `Fusion Formula: S_fused = (0.60 * S_vector) + (0.40 * S_graph)\n- chunk-vec-02 (GraphRetriever Multi-Hop): S_fused = 0.935 (Rank 1, delta +1)\n- chunk-vec-01 (VectorStore Implementation): S_fused = 0.917 (Rank 2, delta -1)\n- chunk-vec-03 (Hybrid Fusion Alpha): S_fused = 0.892 (Rank 3, delta +1)`,
        metricsSummary: 'Re-ranked 6 items, MRR = 0.912'
      },
      {
        id: 5,
        title: 'Step 5: Final LLM Synthesis',
        category: 'synthesis',
        status: 'completed',
        durationMs: 110,
        description: 'Synthesized grounded answer with explicit citations back to vector chunks and graph nodes.',
        queryLanguage: 'text',
        codeSnippet: `Generated response with 4 source citations. Total prompt tokens: 840, completion tokens: 285. Hallucination check: PASS.`,
        metricsSummary: 'Synthesized in 110ms (1,125 tokens)'
      }
    ],
    citations: [
      {
        id: 'cit-1',
        type: 'graph',
        targetId: 'node-graph-retriever',
        title: 'GraphRetriever (Entity Node)',
        snippet: 'src/retrieval/graph_retriever.py: Multi-hop Cypher traversal with timeout fallback.',
        score: 0.96
      },
      {
        id: 'cit-2',
        type: 'vector',
        targetId: 'chunk-vec-02',
        title: 'GraphRetriever Implementation Chunk',
        snippet: 'execute_multi_hop_traversal method with allowed relationship filter and 3-hop limit.',
        score: 0.935
      },
      {
        id: 'cit-3',
        type: 'graph',
        targetId: 'node-hybrid-agent',
        title: 'HybridAgent (Orchestrator)',
        snippet: 'src/agent/hybrid_agent.py: Orchestrates parallel dispatch and degrades to alpha=1.0 on timeout.',
        score: 0.95
      },
      {
        id: 'cit-4',
        type: 'vector',
        targetId: 'chunk-vec-03',
        title: 'FusionReranker Implementation Chunk',
        snippet: 'compute_hybrid_fusion_score function with clamped alpha formula.',
        score: 0.892
      }
    ],
    retrievedChunks: INITIAL_VECTOR_CHUNKS,
    graphNodes: INITIAL_GRAPH_NODES.slice(0, 8),
    graphEdges: INITIAL_GRAPH_EDGES.slice(0, 10),
    telemetry: {
      vectorLatencyMs: 78,
      graphLatencyMs: 95,
      llmGenerationMs: 110,
      totalLatencyMs: 325,
      precisionAtK: 0.92,
      mrr: 0.912,
      totalTokens: 1125,
      promptTokens: 840,
      completionTokens: 285,
      fusionAlpha: 0.60
    }
  }
};
