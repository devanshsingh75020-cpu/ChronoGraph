import React from 'react';
import {
  ExecutionMode,
  FailureSimulationType
} from '../types/rag';

interface HeaderProps {
  activeTab: 'console' | 'graph' | 'chunks' | 'telemetry' | 'upload';
  setActiveTab: (tab: 'console' | 'graph' | 'chunks' | 'telemetry' | 'upload') => void;
  executionMode: ExecutionMode;
  setExecutionMode: (mode: ExecutionMode) => void;
  alpha: number;
  setAlpha: (alpha: number) => void;
  activeSimulation: FailureSimulationType;
  setActiveSimulation: (sim: FailureSimulationType) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  executionMode,
  setExecutionMode,
  alpha,
  setAlpha,
  activeSimulation,
  setActiveSimulation
}) => {
  return (
    <header className="border-b border-slate-800 bg-[#0A0F1D]/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Stack */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <span className="text-white font-black text-lg">H</span>
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              Hybrid Agentic RAG
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-semibold">
                v2.0 Placement Edition
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">
              pgvector + Neo4j Graphiti Knowledge Graph
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          {(
            [
              { id: 'console', label: 'Console', icon: '⚡' },
              { id: 'graph', label: 'Graph', icon: '🕸️' },
              { id: 'chunks', label: 'Chunks', icon: '📑' },
              { id: 'telemetry', label: 'Telemetry', icon: '📊' },
              { id: 'upload', label: 'Upload', icon: '📤' }
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === tab.id
                  ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Controls: Mode & Alpha */}
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            {(['hybrid', 'vector', 'graph'] as ExecutionMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setExecutionMode(mode)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                  executionMode === mode
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {executionMode === 'hybrid' && (
            <div className="flex items-center gap-2 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-mono text-slate-400">α: {alpha.toFixed(2)}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={alpha}
                onChange={e => setAlpha(parseFloat(e.target.value))}
                className="w-20 accent-cyan-500 cursor-pointer h-1 bg-slate-700 rounded-lg"
                title="Convex fusion weight: alpha * Vector + (1 - alpha) * Graph"
              />
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
