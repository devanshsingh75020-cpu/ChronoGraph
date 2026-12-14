import React from 'react';
import { Sparkles, Network, Database, GitFork, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react';
import { ScenarioPreset, ExecutionMode } from '../types/rag';
import { SCENARIO_PRESETS } from '../mock/mockData';

interface ScenarioPresetsProps {
  onSelectPreset: (preset: ScenarioPreset) => void;
  activeQuery: string;
}

export const ScenarioPresets: React.FC<ScenarioPresetsProps> = ({
  onSelectPreset,
  activeQuery
}) => {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'multi-hop':
        return <Network className="w-4 h-4 text-purple-400" />;
      case 'semantic':
        return <Database className="w-4 h-4 text-emerald-400" />;
      case 'agentic-conflict':
        return <GitFork className="w-4 h-4 text-cyan-400" />;
      case 'cyclic':
        return <RefreshCw className="w-4 h-4 text-amber-400" />;
      case 'hallucination':
        return <ShieldCheck className="w-4 h-4 text-rose-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-cyan-400" />;
    }
  };

  const getModeBadge = (mode: ExecutionMode) => {
    switch (mode) {
      case 'hybrid':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
            Hybrid Mode
          </span>
        );
      case 'vector':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono">
            Vector Mode
          </span>
        );
      case 'graph':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800 font-mono">
            Graph Mode
          </span>
        );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Pre-Loaded Benchmark Scenarios & Test Bench</span>
        </h3>
        <span className="text-xs text-slate-400 font-mono">
          Click any preset to execute live trace
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {SCENARIO_PRESETS.map((preset) => {
          const isActive = activeQuery === preset.query;

          return (
            <div
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group shadow-glass ${
                isActive
                  ? 'border-cyan-500/80 bg-[#161F30] shadow-neon-cyan ring-1 ring-cyan-500/40'
                  : 'border-slate-800/80 bg-[#111827]/80 hover:bg-[#161F30] hover:border-slate-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getCategoryIcon(preset.category)}
                    <h4 className="font-semibold text-xs text-slate-200 font-sans">
                      {preset.title}
                    </h4>
                  </div>
                  {getModeBadge(preset.recommendedMode)}
                </div>

                <p className="text-xs text-cyan-200/90 font-mono bg-black/40 p-2 rounded-xl border border-slate-800/80 line-clamp-2">
                  &ldquo;{preset.query}&rdquo;
                </p>

                <p className="text-[11px] text-slate-400 font-sans leading-relaxed line-clamp-2">
                  {preset.description}
                </p>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-500 group-hover:text-slate-300 transition-colors">
                <span>Expected: ~{preset.expectedLatencyMs}ms</span>
                <span className="text-cyan-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>Run Benchmark</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
