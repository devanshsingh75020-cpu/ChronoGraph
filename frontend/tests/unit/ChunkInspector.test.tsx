import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ChunkInspector } from '../../src/components/ChunkInspector';
import { INITIAL_VECTOR_CHUNKS } from '../../src/mock/mockData';

describe('ChunkInspector Component', () => {
  it('renders chunks, cosine scores, and view mode toggle buttons', () => {
    const handleSelectChunk = vi.fn();

    render(
      <ChunkInspector
        chunks={INITIAL_VECTOR_CHUNKS}
        selectedChunkId={null}
        onSelectChunk={handleSelectChunk}
      />
    );

    expect(screen.getByText(/Vector Embeddings & Dense Chunk Inspector/)).toBeInTheDocument();
    expect(screen.getByText('Cards')).toBeInTheDocument();
    expect(screen.getByText('Table')).toBeInTheDocument();
  });

  it('switches between card and table view modes', () => {
    render(
      <ChunkInspector
        chunks={INITIAL_VECTOR_CHUNKS}
        selectedChunkId={null}
        onSelectChunk={vi.fn()}
      />
    );

    const tableToggle = screen.getByText('Table');
    fireEvent.click(tableToggle);
    expect(screen.getByText('Document Source')).toBeInTheDocument();
    expect(screen.getByText('Cosine Similarity')).toBeInTheDocument();
  });

  it('filters chunks by similarity threshold slider', () => {
    render(
      <ChunkInspector
        chunks={INITIAL_VECTOR_CHUNKS}
        selectedChunkId={null}
        onSelectChunk={vi.fn()}
      />
    );

    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '0.90' } });
    expect(screen.getByText(/≥ 0.90/)).toBeInTheDocument();
  });
});
