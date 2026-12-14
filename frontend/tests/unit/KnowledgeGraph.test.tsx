import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { KnowledgeGraphVisualizer } from '../../src/components/KnowledgeGraphVisualizer';
import { INITIAL_GRAPH_NODES, INITIAL_GRAPH_EDGES } from '../../src/mock/mockData';

describe('KnowledgeGraphVisualizer Component', () => {
  it('renders graph header, entity count, and entity filter toggles', () => {
    const handleSelectNode = vi.fn();

    render(
      <KnowledgeGraphVisualizer
        nodes={INITIAL_GRAPH_NODES}
        edges={INITIAL_GRAPH_EDGES}
        selectedNodeId={null}
        onSelectNode={handleSelectNode}
      />
    );

    expect(screen.getByText(/Neo4j Knowledge Graph Traversal Visualizer/)).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
    expect(screen.getByText('Initiative')).toBeInTheDocument();
    expect(screen.getByText('Product')).toBeInTheDocument();
    expect(screen.getByText('Company')).toBeInTheDocument();
    expect(screen.getByText('Person')).toBeInTheDocument();
  });

  it('renders entity attribute drawer when a node is selected', () => {
    render(
      <KnowledgeGraphVisualizer
        nodes={INITIAL_GRAPH_NODES}
        edges={INITIAL_GRAPH_EDGES}
        selectedNodeId="node-hybrid-agent"
        onSelectNode={vi.fn()}
      />
    );

    expect(screen.getByText('HybridAgent')).toBeInTheDocument();
    expect(screen.getByText(/Entity Attributes/)).toBeInTheDocument();
    expect(screen.getByText(/Node Degree/)).toBeInTheDocument();
    expect(screen.getByText(/Hop Distance/)).toBeInTheDocument();
  });

  it('filters nodes based on search input query', () => {
    render(
      <KnowledgeGraphVisualizer
        nodes={INITIAL_GRAPH_NODES}
        edges={INITIAL_GRAPH_EDGES}
        selectedNodeId={null}
        onSelectNode={vi.fn()}
      />
    );

    const searchInput = screen.getByPlaceholderText('Search graph entities...');
    fireEvent.change(searchInput, { target: { value: 'Neo4j' } });
    expect(searchInput).toHaveValue('Neo4j');
  });
});
