export type ExecutionMode = 'hybrid' | 'vector' | 'graph';

export type EntityType = 'Company' | 'Person' | 'Product' | 'Initiative' | 'Technology';

export type RelationType = 'PARTNERED_WITH' | 'DEVELOPED' | 'INVESTED_IN' | 'ANNOUNCED' | 'COMPETES_WITH' | 'ACQUIRED';

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  degree: number;
  hopDistance: number;
  properties: {
    module?: string;
    filepath?: string;
    lines?: string;
    summary?: string;
    confidence?: number;
    author?: string;
    version?: string;
    category?: string;
    [key: string]: unknown;
  };
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface GraphEdge {
  id: string;
  source: string | GraphNode;
  target: string | GraphNode;
  relationship: RelationType;
  weight: number;
  properties?: {
    frequency?: number;
    criticality?: 'low' | 'medium' | 'high';
    context?: string;
  };
}

export interface VectorChunk {
  id: string;
  docSource: string;
  content: string;
  similarityScore: number; // 0.0 - 1.0
  tokenCount: number;
  offsetStart: number;
  offsetEnd: number;
  embeddingDimensions: number[]; // Preview slice of dense vector, e.g. 1536-dim
  metadata: {
    section?: string;
    model?: string;
    updatedAt?: string;
    hasCodeBlock?: boolean;
    language?: string;
  };
  graphRelevanceScore?: number;
  fusedScore?: number;
  rank?: number;
  preRank?: number;
}

export interface ReasoningStep {
  id: number;
  title: string;
  category: 'plan' | 'retrieve' | 'graph' | 'rerank' | 'synthesis';
  status: 'pending' | 'running' | 'completed' | 'error';
  durationMs: number;
  description: string;
  codeSnippet?: string;
  queryLanguage?: 'cypher' | 'json' | 'sql' | 'text';
  metricsSummary?: string;
  details?: Record<string, unknown>;
}

export interface SourceCitation {
  id: string;
  type: 'vector' | 'graph';
  targetId: string;
  title: string;
  snippet: string;
  score: number;
}

export interface TelemetryMetrics {
  vectorLatencyMs: number;
  graphLatencyMs: number;
  llmGenerationMs: number;
  totalLatencyMs: number;
  precisionAtK: number;
  mrr: number; // Mean Reciprocal Rank
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  fusionAlpha: number; // 0.0 to 1.0
}

export interface ScenarioPreset {
  id: string;
  title: string;
  category: 'multi-hop' | 'semantic' | 'agentic-conflict' | 'cyclic' | 'hallucination';
  query: string;
  recommendedMode: ExecutionMode;
  description: string;
  expectedLatencyMs: number;
}

export interface QueryResult {
  query: string;
  mode: ExecutionMode;
  answer: string;
  reasoningSteps: ReasoningStep[];
  citations: SourceCitation[];
  retrievedChunks: VectorChunk[];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  telemetry: TelemetryMetrics;
}

export type FailureSimulationType = 'none' | 'graph_timeout' | 'vector_unready' | 'reranker_oom' | 'rate_limit';
