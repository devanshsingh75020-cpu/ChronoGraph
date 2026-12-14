import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Database,
  Network,
  Share2,
  Copy,
  Check,
  Zap,
  ArrowRight
} from 'lucide-react';
import { ExecutionMode, ReasoningStep, SourceCitation, QueryResult } from '../types/rag';

interface QueryConsoleProps {
  query: string;
  setQuery: (q: string) => void;
  mode: ExecutionMode;
  setMode: (m: ExecutionMode) => void;
  onExecute: () => void;
  isExecuting: boolean;
  steps: ReasoningStep[];
  result: QueryResult | null;
  onCitationClick: (citation: SourceCitation) => void;
}

export const QueryConsole: React.FC<QueryConsoleProps> = ({
  query,
  setQuery,
  mode,
  setMode,
  onExecute,
  isExecuting,
  steps,
  result,
  onCitationClick
}) => {
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true
  });
  const [copied, setCopied] = useState(false);

  const toggleStep = (stepId: number) => {
    setExpandedSteps(prev => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const handleCopyAnswer = () => {
    if (result?.answer) {
      navigator.clipboard.writeText(result.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isExecuting && query.trim()) {
      onExecute();
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Query Bar & Mode Selector */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 lg:p-5 shadow-glass">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between mb-4">
          {/* Mode Selector Pill Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 rounded-xl border border-slate-800 self-start md:self-auto overflow-x-auto max-w-full">
            <button
              onClick={() => setMode('hybrid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'hybrid'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Hybrid Agentic</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                Auto-Route
              </span>
            </button>

            <button
              onClick={() => setMode('vector')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'vector'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>Dense Vector Only</span>
            </button>

            <button
              onClick={() => setMode('graph')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'graph'
                  ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Network className="w-3.5 h-3.5 text-purple-400" />
              <span>Knowledge Graph Only</span>
            </button>
          </div>

          <div className="text-xs text-slate-400 flex items-center gap-2 font-mono">
            <span>Routing Policy:</span>
            <span className="text-cyan-400 font-semibold uppercase">{mode}</span>
          </div>
        </div>

        {/* Input Bar */}
        <div className="relative flex items-center">
          <div className="absolute left-4 pointer-events-none text-slate-400">
            <Search className="w-5 h-5 text-cyan-400/80" />
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about the repository or select a pre-loaded preset..."
            className="w-full pl-12 pr-32 py-3.5 bg-slate-900/90 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 font-sans text-sm md:text-base shadow-inner transition-all"
          />

          <button
            onClick={onExecute}
            disabled={isExecuting || !query.trim()}
            className="absolute right-2.5 px-4 py-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg shadow-neon-cyan flex items-center gap-1.5 transition-all"
          >
            {isExecuting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Routing...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Execute</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Grid Layout: Left is Reasoning Trace, Right is Synthesized Response */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Step-by-Step Reasoning Trace (5 cols on lg) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Agentic Reasoning Trace</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {(steps ?? []).filter(s => s.status === 'completed').length} / 5 Steps
            </span>
          </div>

          <div className="space-y-3">
            {(steps ?? []).map((step) => {
              const isExpanded = !!expandedSteps[step.id];
              const isRunning = step.status === 'running';
              const isCompleted = step.status === 'completed';
              const isError = step.status === 'error';

              return (
                <div
                  key={step.id}
                  className={`border rounded-xl transition-all overflow-hidden ${
                    isRunning
                      ? 'border-cyan-500/60 bg-cyan-950/20 shadow-neon-cyan'
                      : isCompleted
                      ? 'border-slate-800 bg-slate-900/60'
                      : isError
                      ? 'border-rose-500/60 bg-rose-950/20'
                      : 'border-slate-800/40 bg-slate-900/30 opacity-60'
                  }`}
                >
                  <button
                    onClick={() => toggleStep(step.id)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {isRunning && (
                        <div className="w-4 h-4 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin shrink-0" />
                      )}
                      {isError && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                      {!isCompleted && !isRunning && !isError && (
                        <Clock className="w-4 h-4 text-slate-600 shrink-0" />
                      )}

                      <span className="text-xs font-semibold text-slate-200">
                        {step.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {step.durationMs > 0 && (
                        <span className="text-[11px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded">
                          {step.durationMs}ms
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-slate-800/60 space-y-2">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {step.description}
                      </p>

                      {step.codeSnippet && (
                        <div className="mt-2 rounded-lg bg-black/60 p-2.5 border border-slate-800 font-mono text-[11px] text-cyan-200 overflow-x-auto max-h-48 whitespace-pre leading-5">
                          {step.codeSnippet}
                        </div>
                      )}

                      {step.metricsSummary && (
                        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 pt-1">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          <span>{step.metricsSummary}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Rendered Response & Citations (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Synthesized Response & Citations</span>
            </h3>

            {result && (
              <button
                onClick={handleCopyAnswer}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 font-mono transition-colors"
                title="Copy response markdown"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>

          <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-5 shadow-glass min-h-[460px] flex flex-col justify-between">
            {result ? (
              <div className="space-y-5">
                {/* Answer Markdown Render */}
                <div className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed space-y-3 font-sans">
                  {result.answer.split('\n\n').map((paragraph, idx) => {
                    if (paragraph.startsWith('###')) {
                      return (
                        <h4 key={idx} className="text-base font-bold text-cyan-300 pt-1">
                          {paragraph.replace('###', '').trim()}
                        </h4>
                      );
                    }
                    if (paragraph.startsWith('1.') || paragraph.startsWith('-')) {
                      return (
                        <div key={idx} className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 text-xs font-mono space-y-1.5 whitespace-pre-wrap">
                          {paragraph}
                        </div>
                      );
                    }
                    return (
                      <p key={idx} className="text-xs md:text-sm text-slate-300">
                        {paragraph}
                      </p>
                    );
                  })}
                </div>

                {/* Source Citation Badges */}
                <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Verified Source Citations ({result.citations.length})</span>
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Click badge to inspect target
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {result.citations.map((citation) => {
                      const isGraph = citation.type === 'graph';
                      return (
                        <button
                          key={citation.id}
                          onClick={() => onCitationClick(citation)}
                          className={`group text-left px-3 py-2 rounded-xl text-xs font-mono border transition-all flex items-center gap-2 ${
                            isGraph
                              ? 'bg-purple-950/40 border-purple-500/40 text-purple-300 hover:bg-purple-900/50 hover:border-purple-400'
                              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50 hover:border-emerald-400'
                          }`}
                        >
                          {isGraph ? (
                            <Network className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                          ) : (
                            <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                          <div className="truncate max-w-[200px]">
                            <div className="font-semibold truncate">{citation.title}</div>
                            <div className="text-[10px] text-slate-400 truncate opacity-80">
                              Score: {citation.score.toFixed(3)}
                            </div>
                          </div>
                          <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity ml-1" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 my-auto">
                <Sparkles className="w-12 h-12 text-slate-700 mb-3 animate-pulse" />
                <h4 className="text-sm font-medium text-slate-300">Ready for Agent Execution</h4>
                <p className="text-xs text-slate-500 max-w-sm mt-1">
                  Type an arbitrary query or select one of the pre-loaded benchmark scenarios below to inspect dynamic agent routing.
                </p>
              </div>
            )}

            {/* Quick Metrics Footer */}
            {result && (
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400">
                <div className="flex items-center gap-3">
                  <span>Latency: <strong className="text-cyan-400">{result.telemetry.totalLatencyMs}ms</strong></span>
                  <span>Precision@K: <strong className="text-emerald-400">{result.telemetry.precisionAtK}</strong></span>
                  <span>MRR: <strong className="text-purple-400">{result.telemetry.mrr}</strong></span>
                </div>
                <div>Tokens: <strong className="text-amber-400">{result.telemetry.totalTokens}</strong></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
