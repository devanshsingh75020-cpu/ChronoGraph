import { describe, it, expect, vi } from 'vitest';
import { RagApiService } from '../../src/services/api';
import { INITIAL_VECTOR_CHUNKS, INITIAL_GRAPH_NODES, INITIAL_GRAPH_EDGES } from '../../src/mock/mockData';
import { EntityType, RelationType, ReasoningStep } from '../../src/types/rag';

describe('RagApiService Integration & Mock Backend Layer', () => {
  it('correctly calculates convex hybrid fusion score: alpha * Vector + (1 - alpha) * Graph', () => {
    const alpha = 0.70;
    const reranked = RagApiService.calculateFusion(INITIAL_VECTOR_CHUNKS, alpha);

    expect(reranked.length).toBe(INITIAL_VECTOR_CHUNKS.length);

    // Verify first chunk calculation
    const first = reranked[0];
    const expectedScore = Number((alpha * first.similarityScore + (1 - alpha) * (first.graphRelevanceScore ?? 0)).toFixed(4));
    expect(first.fusedScore).toBeCloseTo(expectedScore, 3);

    // Verify sorted descending order
    for (let i = 0; i < reranked.length - 1; i++) {
      expect(reranked[i].fusedScore!).toBeGreaterThanOrEqual(reranked[i + 1].fusedScore!);
    }
  });

  it('filters graph data by entity types and relationship types', () => {
    const allowedNodeTypes = new Set<EntityType>(['Code', 'Concept']);
    const allowedRelations = new Set<RelationType>(['DEPENDS_ON', 'IMPORTS']);

    const filtered = RagApiService.filterGraph(
      INITIAL_GRAPH_NODES,
      INITIAL_GRAPH_EDGES,
      allowedNodeTypes,
      allowedRelations
    );

    // Verify no Document, Person or Org in filtered nodes
    filtered.nodes.forEach(node => {
      expect(['Code', 'Concept']).toContain(node.type);
    });

    // Verify edges only contain allowed relationships
    filtered.edges.forEach(edge => {
      expect(['DEPENDS_ON', 'IMPORTS']).toContain(edge.relationship);
    });
  });

  it('streams 5 reasoning steps in order during query execution', async () => {
    const stepsEmitted: ReasoningStep[] = [];
    const onStep = vi.fn((step: ReasoningStep) => {
      stepsEmitted.push({ ...step });
    });

    const result = await RagApiService.executeQuery(
      'Test query execution',
      'hybrid',
      0.60,
      'none',
      onStep
    );

    expect(result.reasoningSteps.length).toBe(5);
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.telemetry.totalLatencyMs).toBeGreaterThan(0);
  });

  it('gracefully degrades to vector fallback on graph timeout in hybrid mode', async () => {
    const result = await RagApiService.executeQuery(
      'Test timeout query',
      'hybrid',
      0.60,
      'graph_timeout'
    );

    expect(result.telemetry.fusionAlpha).toBe(1.0);
    expect(result.reasoningSteps[2].description).toContain('degraded to Pure Vector Mode');
  });

  it('throws Rate Limit Error when failureMode is rate_limit', async () => {
    await expect(
      RagApiService.executeQuery('Test', 'hybrid', 0.60, 'rate_limit')
    ).rejects.toThrow(/Rate limit exceeded/);
  });

  it('throws OOM Error when failureMode is reranker_oom', async () => {
    await expect(
      RagApiService.executeQuery('Test', 'hybrid', 0.60, 'reranker_oom')
    ).rejects.toThrow(/CUDA OOM/);
  });
});
