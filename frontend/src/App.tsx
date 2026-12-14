import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { QueryConsole } from './components/QueryConsole';
import { KnowledgeGraphVisualizer } from './components/KnowledgeGraphVisualizer';
import { ChunkInspector } from './components/ChunkInspector';
import { TelemetryDashboard } from './components/TelemetryDashboard';
import { ScenarioPresets } from './components/ScenarioPresets';
import { DocumentUploadPanel } from './components/DocumentUploadPanel';
import {
  ExecutionMode,
  ReasoningStep,
  QueryResult,
  VectorChunk,
  GraphNode,
  SourceCitation,
  FailureSimulationType
} from './types/rag';
import { RagApiService } from './services/api';
import { INITIAL_GRAPH_NODES, INITIAL_GRAPH_EDGES, INITIAL_VECTOR_CHUNKS } from './mock/mockData';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'console' | 'graph' | 'chunks' | 'telemetry' | 'upload'>('console');
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('hybrid');
  const [alpha, setAlpha] = useState<number>(0.6);
  const [activeSimulation, setActiveSimulation] = useState<FailureSimulationType>('none');
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);

  const [query, setQuery] = useState<string>('How do Apple and TSMC coordinate on 3nm chips and AI Silicon?');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [streamingDelta, setStreamingDelta] = useState<string>('');
  const [reasoningSteps, setReasoningSteps] = useState<ReasoningStep[]>([]);
  const [graphNodes, setGraphNodes] = useState<GraphNode[]>(INITIAL_GRAPH_NODES);
  const [graphEdges, setGraphEdges] = useState<any[]>(INITIAL_GRAPH_EDGES);
  const [selectedCitation, setSelectedCitation] = useState<SourceCitation | null>(null);
  const [selectedChunkId, setSelectedChunkId] = useState<string | null>(null);
  const [userRating, setUserRating] = useState<'positive' | 'negative' | null>(null);

  // Recalculate chunks whenever alpha or live chunks change
  const currentChunks = React.useMemo(() => {
    const rawChunks = queryResult?.retrievedChunks || INITIAL_VECTOR_CHUNKS;
    return RagApiService.computeHybridScores(rawChunks, alpha);
  }, [queryResult, alpha]);

  // Load Graph data when toggling live/graph tab
  useEffect(() => {
    RagApiService.fetchKnowledgeGraph(query, isLiveMode).then(res => {
      setGraphNodes(res.nodes);
      setGraphEdges(res.edges);
    });
  }, [isLiveMode, activeTab]);

  // Global Keyboard shortcuts: Ctrl+K for search, 1-5 for tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('console');
        const inputEl = document.querySelector('textarea, input[type="text"]') as HTMLElement;
        inputEl?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleExecuteQuery = useCallback(async (queryText: string) => {
    setQuery(queryText);
    setIsExecuting(true);
    setStreamingDelta('');
    setReasoningSteps([]);
    setUserRating(null);

    try {
      const generator = RagApiService.streamQueryExecution(
        queryText,
        executionMode,
        alpha,
        isLiveMode,
        activeSimulation
      );

      for await (const chunk of generator) {
        if (chunk.step) {
          setReasoningSteps(prev => {
            const idx = prev.findIndex(s => s.id === chunk.step?.id);
            if (idx >= 0 && chunk.step) {
              const updated = [...prev];
              updated[idx] = chunk.step;
              return updated;
            }
            return chunk.step ? [...prev, chunk.step] : prev;
          });
        }
        if (chunk.delta) {
          setStreamingDelta(prev => prev + chunk.delta);
        }
        if (chunk.completeResult) {
          setQueryResult(chunk.completeResult);
        }
      }
    } catch (err) {
      console.error('Execution error:', err);
    } finally {
      setIsExecuting(false);
    }
  }, [executionMode, alpha, isLiveMode, activeSimulation]);

  const handleFeedback = (rating: 'positive' | 'negative') => {
    setUserRating(rating);
    RagApiService.sendFeedback(query, rating);
  };

  const handleExportJson = () => {
    const exportData = {
      query,
      executionMode,
      alpha,
      isLiveMode,
      result: queryResult,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rag-query-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#070B12] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        executionMode={executionMode}
        setExecutionMode={setExecutionMode}
        alpha={alpha}
        setAlpha={setAlpha}
        activeSimulation={activeSimulation}
        setActiveSimulation={setActiveSimulation}
      />

      {/* Mode Indicator & Quick Bar */}
      <div className="bg-slate-900/60 border-b border-slate-800/80 px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700/60 transition-colors">
            <input
              type="checkbox"
              checked={isLiveMode}
              onChange={e => setIsLiveMode(e.target.checked)}
              className="accent-cyan-500 rounded cursor-pointer"
            />
            <span className={isLiveMode ? 'font-semibold text-emerald-400' : 'text-slate-400'}>
              {isLiveMode ? '● LIVE BACKEND (http://localhost:8000)' : '○ DEMO MODE (SAMPLE DATA)'}
            </span>
          </label>
          <span className="text-slate-500 hidden sm:inline">|</span>
          <span className="text-slate-400 hidden sm:inline">
            Press <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded font-mono text-[10px] text-slate-300">Ctrl+K</kbd> to focus search
          </span>
        </div>

        <div className="flex items-center gap-2">
          {queryResult && (
            <button
              onClick={handleExportJson}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs flex items-center gap-1.5 border border-slate-700 transition-colors"
              title="Export query and retrieval trace as JSON"
            >
              <span>📥</span> Export Trace JSON
            </button>
          )}
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border transition-colors ${
              activeTab === 'upload'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <span>📄</span> Ingest Documents
          </button>
        </div>
      </div>

      <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
        {activeTab === 'upload' && (
          <DocumentUploadPanel onUploadSuccess={() => setActiveTab('chunks')} />
        )}

        {activeTab === 'console' && (
          <div className="space-y-6">
            <ScenarioPresets onSelectPreset={presetQuery => handleExecuteQuery(presetQuery)} />

            <QueryConsole
              query={query}
              setQuery={setQuery}
              onExecute={handleExecuteQuery}
              isExecuting={isExecuting}
              streamingDelta={streamingDelta}
              queryResult={queryResult}
              reasoningSteps={reasoningSteps}
              selectedCitation={selectedCitation}
              setSelectedCitation={setSelectedCitation}
              onInspectChunk={chunkId => {
                setSelectedChunkId(chunkId);
                setActiveTab('chunks');
              }}
            />

            {/* User Feedback & Rating Bar */}
            {queryResult && (
              <div className="flex items-center justify-between p-3.5 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                <span>Was this synthesized answer accurate and well-grounded?</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleFeedback('positive')}
                    className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 transition-colors ${
                      userRating === 'positive'
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 font-medium'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                    }`}
                  >
                    👍 Grounded
                  </button>
                  <button
                    onClick={() => handleFeedback('negative')}
                    className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 transition-colors ${
                      userRating === 'negative'
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-400 font-medium'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                    }`}
                  >
                    👎 Needs Correction
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'graph' && (
          <KnowledgeGraphVisualizer
            nodes={graphNodes}
            edges={graphEdges}
            onSelectNode={() => {}}
          />
        )}

        {activeTab === 'chunks' && (
          <ChunkInspector
            chunks={currentChunks}
            selectedChunkId={selectedChunkId}
            onSelectChunk={setSelectedChunkId}
            alpha={alpha}
            setAlpha={setAlpha}
          />
        )}

        {activeTab === 'telemetry' && (
          <TelemetryDashboard
            telemetry={queryResult?.telemetry}
            alpha={alpha}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 px-6 py-4 text-center text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2 max-w-7xl mx-auto w-full">
        <div>
          <span>Hybrid Agentic RAG: pgvector semantic search + temporal Neo4j/Graphiti knowledge graph.</span>
        </div>
        <div>
          <span>Built with Pydantic AI, FastAPI, asyncpg, Neo4j, Graphiti, and React.</span>
        </div>
      </footer>
    </div>
  );
};
