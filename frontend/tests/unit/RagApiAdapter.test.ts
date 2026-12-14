import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RagApiService } from '../../src/services/api';
import { INITIAL_VECTOR_CHUNKS } from '../../src/mock/mockData';

describe('RagApiService Adapter & Methods', () => {
  it('correctly calculates hybrid score with alpha = 1.0 (pure vector)', () => {
    const scored = RagApiService.computeHybridScores(INITIAL_VECTOR_CHUNKS, 1.0);
    expect(scored.length).toBe(INITIAL_VECTOR_CHUNKS.length);
    scored.forEach(chunk => {
      expect(chunk.hybridScore).toBeCloseTo(chunk.similarityScore, 2);
    });
  });

  it('correctly calculates hybrid score with alpha = 0.0 (pure graph)', () => {
    const scored = RagApiService.computeHybridScores(INITIAL_VECTOR_CHUNKS, 0.0);
    expect(scored.length).toBe(INITIAL_VECTOR_CHUNKS.length);
    scored.forEach(chunk => {
      expect(chunk.hybridScore).toBeCloseTo(chunk.graphRelevanceScore, 2);
    });
  });

  it('correctly interpolates hybrid score with alpha = 0.5', () => {
    const scored = RagApiService.computeHybridScores(INITIAL_VECTOR_CHUNKS, 0.5);
    const first = scored[0];
    const expected = (0.5 * first.similarityScore) + (0.5 * first.graphRelevanceScore);
    expect(first.hybridScore).toBeCloseTo(expected, 2);
  });

  it('falls back gracefully to sample graph nodes if live backend fails', async () => {
    // Force live mode with offline endpoint
    const graphData = await RagApiService.fetchKnowledgeGraph('test query', true);
    expect(graphData.nodes.length).toBeGreaterThan(0);
    expect(graphData.edges.length).toBeGreaterThan(0);
    expect(graphData.nodes[0]).toHaveProperty('id');
    expect(graphData.nodes[0]).toHaveProperty('type');
  });

  it('falls back gracefully to sample vector chunks if live backend fails', async () => {
    const chunks = await RagApiService.fetchVectorChunks('test query', true);
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]).toHaveProperty('similarityScore');
    expect(chunks[0]).toHaveProperty('graphRelevanceScore');
  });
});
