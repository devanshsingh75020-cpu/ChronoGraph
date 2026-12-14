import React from 'react';
import {
  BarChart3,
  Clock,
  Layers,
  Sparkles,
  Zap,
  Activity,
  AlertTriangle,
  Flame,
  Gauge,
  TrendingUp,
  Cpu
} from 'lucide-react';
import { TelemetryMetrics, VectorChunk, FailureSimulationType } from '../types/rag';

interface TelemetryDashboardProps {
  telemetry: TelemetryMetrics;
  alpha: number;
  onAlphaChange: (newAlpha: number) => void;
  chunks: VectorChunk[];
  failureMode: FailureSimulationType;
  setFailureMode: (f: FailureSimulationType) => void;
}

export const TelemetryDashboard: React.FC<TelemetryDashboardProps> = ({
  telemetry,
  alpha,
  onAlphaChange,
  chunks,
  failureMode,
  setFailureMode
}) => {
  const vectorLatencyPercent = Math.round((telemetry.vectorLatencyMs / telemetry.totalLatencyMs) * 100) || 25;
  const graphLatencyPercent = Math.round((telemetry.graphLatencyMs / telemetry.totalLatencyMs) * 100) || 30;
  const llmLatencyPercent = 100 - vectorLatencyPercent - graphLatencyPercent;

  return (
    <div className="space-y-6">
      {/* 1. Top Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Precision@K Card */}
        <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>Precision@K (k=5)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {(telemetry.precisionAtK * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            Relevant chunks in top-k hybrid context
          </div>
        </div>

        {/* Mean Reciprocal Rank (MRR) Card */}
        <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>Mean Reciprocal Rank (MRR)</span>
            <Gauge className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-purple-400">
            {telemetry.mrr.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            First relevant fact placed at rank #{(1 / telemetry.mrr).toFixed(1)}
          </div>
        </div>

        {/* Total Tokens Used */}
        <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>Token Consumption</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">
            {telemetry.totalTokens.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between">
            <span>Prompt: {telemetry.promptTokens}</span>
            <span>Completion: {telemetry.completionTokens}</span>
          </div>
        </div>

        {/* Total Latency */}
        <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>End-to-End Latency</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-cyan-400">
            {telemetry.totalLatencyMs}ms
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            Forked dispatch + LLM streaming
          </div>
        </div>
      </div>

      {/* 2. Latency Breakdown Visualization */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-5 shadow-glass space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Parallel Latency Breakdown Timeline</span>
          </h3>
          <span className="text-xs font-mono text-slate-400">
            Total: {telemetry.totalLatencyMs}ms
          </span>
        </div>

        {/* Stacked Latency Bar */}
        <div className="space-y-2">
          <div className="h-4 w-full bg-slate-900 rounded-xl overflow-hidden flex shadow-inner">
            <div
              style={{ width: `${vectorLatencyPercent}%` }}
              className="h-full bg-emerald-500 hover:bg-emerald-400 transition-all cursor-pointer"
              title={`Vector Search: ${telemetry.vectorLatencyMs}ms (${vectorLatencyPercent}%)`}
            />
            <div
              style={{ width: `${graphLatencyPercent}%` }}
              className="h-full bg-purple-500 hover:bg-purple-400 transition-all cursor-pointer"
              title={`Graph Traversal: ${telemetry.graphLatencyMs}ms (${graphLatencyPercent}%)`}
            />
            <div
              style={{ width: `${llmLatencyPercent}%` }}
              className="h-full bg-cyan-500 hover:bg-cyan-400 transition-all cursor-pointer"
              title={`LLM Synthesis: ${telemetry.llmGenerationMs}ms (${llmLatencyPercent}%)`}
            />
          </div>

          {/* Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono pt-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-500 shrink-0" />
              <span className="text-slate-300">Vector Search (pgvector):</span>
              <strong className="text-emerald-400">{telemetry.vectorLatencyMs}ms</strong>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-purple-500 shrink-0" />
              <span className="text-slate-300">Graph Traversal (Neo4j):</span>
              <strong className="text-purple-400">{telemetry.graphLatencyMs}ms</strong>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-cyan-500 shrink-0" />
              <span className="text-slate-300">LLM Synthesis (Gemini):</span>
              <strong className="text-cyan-400">{telemetry.llmGenerationMs}ms</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Dynamic Hybrid Fusion Alpha Weight Slider & Rank Shift Simulation */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-5 shadow-glass space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Hybrid Fusion Alpha Weight Tuning</span>
            </h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Dynamically interpolates between Dense Vector Cosine Similarity and Sparse Graph Structural Hop Scores.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 font-mono text-xs">
            <span className="text-slate-400">Formula:</span>
            <span className="text-cyan-300 font-bold">
              {alpha.toFixed(2)} · Vector + {(1 - alpha).toFixed(2)} · Graph
            </span>
          </div>
        </div>

        {/* The Interactive Slider */}
        <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-purple-400 font-semibold">0.0 (Pure Graph Relational)</span>
            <span className="text-cyan-300 font-bold text-sm">α = {alpha.toFixed(2)}</span>
            <span className="text-emerald-400 font-semibold">1.0 (Pure Vector Semantic)</span>
          </div>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={alpha}
            onChange={(e) => onAlphaChange(parseFloat(e.target.value))}
            className="w-full h-2.5 bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 rounded-lg appearance-none cursor-pointer accent-white"
          />

          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>Prioritize Multi-Hop Invariants</span>
            <span>Balanced Agentic Auto-Route (Default: 0.60)</span>
            <span>Prioritize Semantic Passage Similarity</span>
          </div>
        </div>

        {/* Dynamic Reranking Impact Preview Table */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-300 font-mono flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Simulated Dynamic Re-ranking Impact on Top Chunks</span>
          </h4>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/90 text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Current Rank</th>
                  <th className="py-2.5 px-3">Delta Shift</th>
                  <th className="py-2.5 px-3">Chunk ID</th>
                  <th className="py-2.5 px-3">Vector Score</th>
                  <th className="py-2.5 px-3">Graph Score</th>
                  <th className="py-2.5 px-3 font-bold text-cyan-300">Fused Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                {chunks.slice(0, 5).map((chunk, index) => {
                  const gScore = chunk.graphRelevanceScore ?? 0.85;
                  const fused = (alpha * chunk.similarityScore) + ((1 - alpha) * gScore);
                  const rankDelta = (chunk.preRank ?? (index + 1)) - (index + 1);

                  return (
                    <tr key={chunk.id} className="hover:bg-slate-900/50">
                      <td className="py-2.5 px-3 font-bold text-slate-100">#{index + 1}</td>
                      <td className="py-2.5 px-3">
                        {rankDelta > 0 ? (
                          <span className="text-emerald-400 font-bold">▲ +{rankDelta}</span>
                        ) : rankDelta < 0 ? (
                          <span className="text-rose-400 font-bold">▼ {rankDelta}</span>
                        ) : (
                          <span className="text-slate-500">— 0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{chunk.id}</td>
                      <td className="py-2.5 px-3 text-emerald-400">{chunk.similarityScore.toFixed(3)}</td>
                      <td className="py-2.5 px-3 text-purple-400">{gScore.toFixed(3)}</td>
                      <td className="py-2.5 px-3 font-bold text-cyan-400">{fused.toFixed(4)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Failure Mode Simulation Bench */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-5 shadow-glass space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Resilience & Edge-Case Failure Bench</span>
          </h3>
          <span className="text-xs font-mono text-slate-400">
            Active Mode: <strong className="text-amber-400">{failureMode.toUpperCase()}</strong>
          </span>
        </div>

        <p className="text-xs text-slate-400 font-sans">
          Simulate real-world cloud microservice disruptions to evaluate agent fallback behaviors and graceful degradation.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono text-xs">
          <button
            onClick={() => setFailureMode('none')}
            className={`p-2 rounded-xl border text-center transition-all ${
              failureMode === 'none'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Normal (No Failure)
          </button>

          <button
            onClick={() => setFailureMode('graph_timeout')}
            className={`p-2 rounded-xl border text-center transition-all ${
              failureMode === 'graph_timeout'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Neo4j Timeout (504)
          </button>

          <button
            onClick={() => setFailureMode('vector_unready')}
            className={`p-2 rounded-xl border text-center transition-all ${
              failureMode === 'vector_unready'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Vector Locked (503)
          </button>

          <button
            onClick={() => setFailureMode('reranker_oom')}
            className={`p-2 rounded-xl border text-center transition-all ${
              failureMode === 'reranker_oom'
                ? 'bg-purple-500/20 text-purple-300 border-purple-500'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            GPU CUDA OOM (500)
          </button>

          <button
            onClick={() => setFailureMode('rate_limit')}
            className={`p-2 rounded-xl border text-center transition-all ${
              failureMode === 'rate_limit'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Rate Limit (429)
          </button>
        </div>
      </div>
    </div>
  );
};
