import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { TelemetryDashboard } from '../../src/components/TelemetryDashboard';
import { INITIAL_VECTOR_CHUNKS, DEFAULT_QUERY_RESULTS, SCENARIO_PRESETS } from '../../src/mock/mockData';

describe('TelemetryDashboard Component', () => {
  const mockTelemetry = DEFAULT_QUERY_RESULTS[SCENARIO_PRESETS[0].query].telemetry;

  it('renders precision, MRR, latency breakdown, and alpha slider', () => {
    const handleAlphaChange = vi.fn();
    const handleSetFailure = vi.fn();

    render(
      <TelemetryDashboard
        telemetry={mockTelemetry}
        alpha={0.60}
        onAlphaChange={handleAlphaChange}
        chunks={INITIAL_VECTOR_CHUNKS}
        failureMode="none"
        setFailureMode={handleSetFailure}
      />
    );

    expect(screen.getByText(/Precision@K/)).toBeInTheDocument();
    expect(screen.getByText(/Mean Reciprocal Rank/)).toBeInTheDocument();
    expect(screen.getByText(/Parallel Latency Breakdown Timeline/)).toBeInTheDocument();
    expect(screen.getByText(/Hybrid Fusion Alpha Weight Tuning/)).toBeInTheDocument();
  });

  it('calls onAlphaChange when hybrid fusion slider is moved', () => {
    const handleAlphaChange = vi.fn();

    render(
      <TelemetryDashboard
        telemetry={mockTelemetry}
        alpha={0.60}
        onAlphaChange={handleAlphaChange}
        chunks={INITIAL_VECTOR_CHUNKS}
        failureMode="none"
        setFailureMode={vi.fn()}
      />
    );

    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '0.80' } });
    expect(handleAlphaChange).toHaveBeenCalledWith(0.80);
  });

  it('switches failure simulation mode when button clicked', () => {
    const handleSetFailure = vi.fn();

    render(
      <TelemetryDashboard
        telemetry={mockTelemetry}
        alpha={0.60}
        onAlphaChange={vi.fn()}
        chunks={INITIAL_VECTOR_CHUNKS}
        failureMode="none"
        setFailureMode={handleSetFailure}
      />
    );

    const timeoutBtn = screen.getByText(/Neo4j Timeout/);
    fireEvent.click(timeoutBtn);
    expect(handleSetFailure).toHaveBeenCalledWith('graph_timeout');
  });
});
