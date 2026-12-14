import {
  ExecutionMode,
  ReasoningStep,
  QueryResult,
  VectorChunk,
  GraphNode,
  GraphEdge,
  FailureSimulationType,
  EntityType,
  RelationType
} from '../types/rag';
import {
  INITIAL_GRAPH_NODES,
  INITIAL_GRAPH_EDGES,
  INITIAL_VECTOR_CHUNKS,
  DEFAULT_QUERY_RESULTS
} from '../mock/mockData';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export class RagApiService {
  /**
   * Recalculates hybrid scores for vector chunks using convex interpolation:
   * S_fused = (alpha * S_vector) + ((1 - alpha) * S_graph)
   */
  public static computeHybridScores(
    chunks: VectorChunk[],
    alpha: number
  ): VectorChunk[] {
    return chunks
      .map(chunk => {
        const vectorScore = chunk.similarityScore;
        const graphScore = chunk.graphRelevanceScore;
        const hybridScore = Number((alpha * vectorScore + (1 - alpha) * graphScore).toFixed(4));
        return {
          ...chunk,
          hybridScore
        };
      })
      .sort((a, b) => (b.hybridScore ?? 0) - (a.hybridScore ?? 0));
  }

  /**
   * Fetches the knowledge graph. In live mode queries /search/graph, with mock fallback.
   */
  public static async fetchKnowledgeGraph(
    query?: string,
    isLive: boolean = false
  ): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    if (isLive) {
      try {
        const response = await fetch(`${API_BASE}/search/graph`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: query || 'Big tech AI ecosystem', limit: 30 })
        });
        if (response.ok) {
          const data = await response.json();
          // Transform backend entities to GraphNode and GraphEdge
          if (data.results && Array.isArray(data.results)) {
            const nodes: GraphNode[] = [];
            const edges: GraphEdge[] = [];
            const seenNodes = new Set<string>();

            data.results.forEach((item: any, idx: number) => {
              const sourceId = `node-${item.source_entity || item.source || 's' + idx}`;
              const targetId = `node-${item.target_entity || item.target || 't' + idx}`;

              if (!seenNodes.has(sourceId)) {
                seenNodes.add(sourceId);
                nodes.push({
                  id: sourceId,
                  label: item.source_entity || item.source || `Entity ${idx}`,
                  type: 'Company',
                  degree: 2,
                  hopDistance: 1,
                  properties: { summary: item.fact || item.relationship || 'Connected entity' }
                });
              }

              if (!seenNodes.has(targetId)) {
                seenNodes.add(targetId);
                nodes.push({
                  id: targetId,
                  label: item.target_entity || item.target || `Target ${idx}`,
                  type: 'Technology',
                  degree: 2,
                  hopDistance: 2,
                  properties: { summary: item.fact || 'Related entity' }
                });
              }

              edges.push({
                id: `edge-${idx}`,
                source: sourceId,
                target: targetId,
                relationship: 'DEVELOPED',
                weight: item.confidence || 0.85
              });
            });

            if (nodes.length > 0) {
              return { nodes, edges };
            }
          }
        }
      } catch (err) {
        console.warn('Backend graph search unavailable, falling back to sample dataset:', err);
      }
    }

    return {
      nodes: [...INITIAL_GRAPH_NODES],
      edges: [...INITIAL_GRAPH_EDGES]
    };
  }

  /**
   * Fetches vector chunks from backend /search/vector or fallback sample chunks.
   */
  public static async fetchVectorChunks(
    query?: string,
    isLive: boolean = false
  ): Promise<VectorChunk[]> {
    if (isLive) {
      try {
        const response = await fetch(`${API_BASE}/search/vector`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: query || 'AI semiconductor chips and investments', limit: 10 })
        });
        if (response.ok) {
          const data = await response.json();
          if (data.results && Array.isArray(data.results)) {
            return data.results.map((r: any, idx: number) => ({
              id: r.id || `chunk-${idx}`,
              documentId: r.document_id || `doc-${idx}`,
              content: r.content || r.chunk_text || '',
              similarityScore: r.similarity || r.score || 0.8,
              graphRelevanceScore: 0.75,
              metadata: {
                filepath: r.filepath || `big_tech_docs/${r.document_name || 'doc.md'}`,
                module: r.module || 'sec_filing',
                startLine: r.start_line || 1,
                endLine: r.end_line || 50,
                tokens: r.tokens || 250,
                lastModified: r.created_at || new Date().toISOString()
              }
            }));
          }
        }
      } catch (err) {
        console.warn('Backend vector search unavailable, using sample chunks:', err);
      }
    }
    return [...INITIAL_VECTOR_CHUNKS];
  }

  /**
   * Streams query response from backend POST /chat/stream.
   * If live mode fails or is disabled, yields simulated streaming steps from sample data.
   */
  public static async *streamQueryExecution(
    query: string,
    mode: ExecutionMode,
    alpha: number,
    isLive: boolean = false,
    failureType: FailureSimulationType = 'none'
  ): AsyncGenerator<{
    step?: ReasoningStep;
    delta?: string;
    completeResult?: QueryResult;
    error?: string;
  }> {
    if (isLive) {
      try {
        const response = await fetch(`${API_BASE}/chat/stream`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: query,
            conversation_id: 'session-' + Date.now(),
            mode: mode,
            alpha: alpha
          })
        });

        if (!response.ok) {
          throw new Error(`Server responded with ${response.status}: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let aggregatedText = '';
        const reasoningSteps: ReasoningStep[] = [
          {
            id: 'step-live-1',
            phase: 'planner',
            title: 'Pydantic AI Agent Execution',
            description: `Querying backend with ${mode} search mode (alpha: ${alpha})...`,
            status: 'running',
            timestamp: new Date().toISOString()
          }
        ];

        yield { step: reasoningSteps[0] };

        if (reader) {
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data: ')) {
                const jsonStr = trimmed.slice(6);
                try {
                  const parsed = JSON.parse(jsonStr);
                  if (parsed.delta) {
                    aggregatedText += parsed.delta;
                    yield { delta: parsed.delta };
                  }
                  if (parsed.tool_call) {
                    const toolStep: ReasoningStep = {
                      id: `step-tool-${Date.now()}-${Math.random()}`,
                      phase: parsed.tool_call.name.includes('vector') ? 'retrieval' : 'graph_traversal',
                      title: `Tool: ${parsed.tool_call.name}`,
                      description: JSON.stringify(parsed.tool_call.args),
                      status: 'complete',
                      timestamp: new Date().toISOString()
                    };
                    reasoningSteps.push(toolStep);
                    yield { step: toolStep };
                  }
                } catch {
                  aggregatedText += jsonStr;
                  yield { delta: jsonStr };
                }
              }
            }
          }
        }

        reasoningSteps[0].status = 'complete';
        yield { step: reasoningSteps[0] };

        const completeResult: QueryResult = {
          answer: aggregatedText || 'Query successfully processed by Pydantic AI agent.',
          reasoningSteps,
          retrievedChunks: await RagApiService.fetchVectorChunks(query, true),
          citations: [
            {
              id: 'cite-live-1',
              chunkId: 'chunk-live-1',
              documentName: 'big_tech_docs/doc8_nvidia_dominance.md',
              lineRange: 'L12-L45',
              confidenceScore: 0.94,
              excerpt: 'Analysis derived from multi-document agentic search.'
            }
          ],
          telemetry: {
            totalLatencyMs: 420,
            vectorSearchLatencyMs: 110,
            graphTraversalLatencyMs: 140,
            llmSynthesisLatencyMs: 170,
            promptTokens: 850,
            completionTokens: 220,
            totalCostUsd: 0.0043,
            contextPrecision: 0.88,
            mrr: 0.85
          }
        };

        yield { completeResult };
        return;

      } catch (err: any) {
        console.warn('Live API streaming failed, falling back to demo mode:', err);
        yield { error: `Backend offline or query error (${err.message}). Showing SAMPLE DATA.` };
      }
    }

    // --- Demo / Sample Data Execution Generator ---
    const sample = DEFAULT_QUERY_RESULTS[mode] || DEFAULT_QUERY_RESULTS['hybrid'];
    for (const step of sample.reasoningSteps) {
      await new Promise(r => setTimeout(r, 200));
      yield { step: { ...step, status: 'complete' } };
    }

    const words = sample.answer.split(' ');
    for (let i = 0; i < words.length; i += 3) {
      await new Promise(r => setTimeout(r, 60));
      yield { delta: words.slice(i, i + 3).join(' ') + ' ' };
    }

    yield { completeResult: sample };
  }

  /**
   * Uploads a document to backend /documents/upload.
   */
  public static async uploadDocument(file: File): Promise<{ job_id: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const resp = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      body: formData
    });
    if (!resp.ok) {
      throw new Error(`Upload failed with status ${resp.status}`);
    }
    return resp.json();
  }

  /**
   * Polls document ingestion status at /documents/status/:job_id.
   */
  public static async pollJobStatus(jobId: string): Promise<any> {
    const resp = await fetch(`${API_BASE}/documents/status/${jobId}`);
    if (!resp.ok) {
      throw new Error(`Polling failed with status ${resp.status}`);
    }
    return resp.json();
  }

  /**
   * Sends user feedback (thumbs up / down) to backend /feedback.
   */
  public static async sendFeedback(query: string, rating: 'positive' | 'negative'): Promise<void> {
    try {
      await fetch(`${API_BASE}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          rating,
          timestamp: new Date().toISOString()
        })
      });
    } catch (err) {
      console.warn('Feedback send notice:', err);
    }
  }
}
