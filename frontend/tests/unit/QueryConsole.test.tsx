import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { QueryConsole } from '../../src/components/QueryConsole';
import { DEFAULT_QUERY_RESULTS, SCENARIO_PRESETS } from '../../src/mock/mockData';

describe('QueryConsole Component', () => {
  const mockPreset = SCENARIO_PRESETS[0];
  const mockResult = DEFAULT_QUERY_RESULTS[mockPreset.query];

  it('renders query input and execution modes', () => {
    const handleExecute = vi.fn();
    const handleSetMode = vi.fn();
    const handleSetQuery = vi.fn();
    const handleCitationClick = vi.fn();

    render(
      <QueryConsole
        query={mockPreset.query}
        setQuery={handleSetQuery}
        mode="hybrid"
        setMode={handleSetMode}
        onExecute={handleExecute}
        isExecuting={false}
        steps={mockResult.reasoningSteps}
        result={mockResult}
        onCitationClick={handleCitationClick}
      />
    );

    // Verify input value
    expect(screen.getByDisplayValue(mockPreset.query)).toBeInTheDocument();

    // Verify mode buttons
    expect(screen.getByText('Hybrid Agentic')).toBeInTheDocument();
    expect(screen.getByText('Dense Vector Only')).toBeInTheDocument();
    expect(screen.getByText('Knowledge Graph Only')).toBeInTheDocument();
  });

  it('switches execution mode on button click', () => {
    const handleSetMode = vi.fn();

    render(
      <QueryConsole
        query="Test query"
        setQuery={vi.fn()}
        mode="hybrid"
        setMode={handleSetMode}
        onExecute={vi.fn()}
        isExecuting={false}
        steps={mockResult.reasoningSteps}
        result={mockResult}
        onCitationClick={vi.fn()}
      />
    );

    const vectorButton = screen.getByText('Dense Vector Only');
    fireEvent.click(vectorButton);
    expect(handleSetMode).toHaveBeenCalledWith('vector');

    const graphButton = screen.getByText('Knowledge Graph Only');
    fireEvent.click(graphButton);
    expect(handleSetMode).toHaveBeenCalledWith('graph');
  });

  it('triggers onExecute on submit button click', () => {
    const handleExecute = vi.fn();

    render(
      <QueryConsole
        query="Test query"
        setQuery={vi.fn()}
        mode="hybrid"
        setMode={vi.fn()}
        onExecute={handleExecute}
        isExecuting={false}
        steps={mockResult.reasoningSteps}
        result={mockResult}
        onCitationClick={vi.fn()}
      />
    );

    const executeBtn = screen.getByText('Execute');
    fireEvent.click(executeBtn);
    expect(handleExecute).toHaveBeenCalledTimes(1);
  });

  it('triggers onCitationClick when a source citation badge is clicked', () => {
    const handleCitationClick = vi.fn();

    render(
      <QueryConsole
        query={mockPreset.query}
        setQuery={vi.fn()}
        mode="hybrid"
        setMode={vi.fn()}
        onExecute={vi.fn()}
        isExecuting={false}
        steps={mockResult.reasoningSteps}
        result={mockResult}
        onCitationClick={handleCitationClick}
      />
    );

    const citationBadge = screen.getByText(/GraphRetriever/);
    fireEvent.click(citationBadge);
    expect(handleCitationClick).toHaveBeenCalled();
  });
});
