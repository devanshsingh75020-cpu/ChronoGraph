import React, { useState, useMemo } from 'react';
import {
  Database,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Search,
  ExternalLink,
  Code2,
  FileCode,
  Layers,
  Sparkles,
  Info,
  X
} from 'lucide-react';
import { VectorChunk } from '../types/rag';

interface ChunkInspectorProps {
  chunks: VectorChunk[];
  selectedChunkId: string | null;
  onSelectChunk: (chunk: VectorChunk | null) => void;
}

export const ChunkInspector: React.FC<ChunkInspectorProps> = ({
  chunks,
  selectedChunkId,
  onSelectChunk
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [minThreshold, setMinThreshold] = useState<number>(0.70);
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectModalChunk, setInspectModalChunk] = useState<VectorChunk | null>(null);

  // Available unique document sources
  const docSources = useMemo(() => {
    const set = new Set(chunks.map(c => c.docSource));
    return ['all', ...Array.from(set)];
  }, [chunks]);

  // Filtered Chunks
  const filteredChunks = useMemo(() => {
    return chunks.filter(c => {
      const scoreMatch = (c.fusedScore ?? c.similarityScore) >= minThreshold;
      const sourceMatch = selectedSource === 'all' || c.docSource === selectedSource;
      const searchMatch = !searchQuery || 
        c.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.docSource.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase());
      return scoreMatch && sourceMatch && searchMatch;
    });
  }, [chunks, minThreshold, selectedSource, searchQuery]);

  // Score Bar Color Helper
  const getScoreColor = (score: number) => {
    if (score >= 0.90) return 'text-emerald-400 bg-emerald-500';
    if (score >= 0.80) return 'text-cyan-400 bg-cyan-500';
    if (score >= 0.70) return 'text-purple-400 bg-purple-500';
    if (score >= 0.60) return 'text-amber-400 bg-amber-500';
    return 'text-rose-400 bg-rose-500';
  };

  return (
    <div className="space-y-4">
      {/* Control Bar: Filters, Threshold Slider, Search, and View Mode Toggle */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-100 text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Vector Embeddings & Dense Chunk Inspector</span>
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono">
              {filteredChunks.length} / {chunks.length} Chunks
            </span>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 ${
                  viewMode === 'cards'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden sm:inline">Cards</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 ${
                  viewMode === 'table'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Tabular View"
              >
                <List className="w-4 h-4" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-800/60 items-center">
          {/* Search Filter (4 cols) */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search in chunks & code..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-mono"
            />
          </div>

          {/* Doc Source Dropdown (4 cols) */}
          <div className="md:col-span-4 flex items-center gap-2">
            <label className="text-xs text-slate-400 font-mono shrink-0">Source:</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-mono"
            >
              {docSources.map((source) => (
                <option key={source} value={source}>
                  {source === 'all' ? 'All Document Sources' : source}
                </option>
              ))}
            </select>
          </div>

          {/* Similarity Threshold Slider (4 cols) */}
          <div className="md:col-span-4 flex items-center gap-2.5 bg-slate-900/60 p-1.5 px-3 rounded-xl border border-slate-800">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <div className="flex-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Threshold</span>
                <span className="text-cyan-300 font-bold">≥ {minThreshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="0.95"
                step="0.01"
                value={minThreshold}
                onChange={(e) => setMinThreshold(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* View Container: Cards or Table */}
      {viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChunks.map((chunk) => {
            const isSelected = selectedChunkId === chunk.id;
            const score = chunk.fusedScore ?? chunk.similarityScore;
            const scoreColor = getScoreColor(score);

            return (
              <div
                key={chunk.id}
                onClick={() => onSelectChunk(chunk)}
                className={`group border rounded-2xl p-4 bg-[#111827]/80 hover:bg-[#161F30] transition-all cursor-pointer flex flex-col justify-between shadow-glass ${
                  isSelected
                    ? 'border-emerald-500/80 shadow-neon-emerald ring-1 ring-emerald-500/50'
                    : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
                        {chunk.metadata.hasCodeBlock ? <Code2 className="w-3.5 h-3.5" /> : <FileCode className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-slate-200 font-mono truncate max-w-[170px]" title={chunk.docSource}>
                          {chunk.docSource.split('/').pop()}
                        </h4>
                        <span className="text-[10px] text-slate-500 font-mono block">
                          ID: {chunk.id}
                        </span>
                      </div>
                    </div>

                    {chunk.rank && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                        Rank #{chunk.rank}
                      </span>
                    )}
                  </div>

                  {/* Similarity Score Visual Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">Cosine Score</span>
                      <span className={`font-bold ${scoreColor.split(' ')[0]}`}>
                        {(score * 100).toFixed(1)}% ({score.toFixed(3)})
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${scoreColor.split(' ')[1]}`}
                        style={{ width: `${score * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Chunk Code Snippet Preview */}
                  <div className="rounded-xl bg-black/60 p-3 border border-slate-800/80 font-mono text-[11px] text-slate-300 max-h-36 overflow-hidden relative whitespace-pre-wrap leading-relaxed">
                    {chunk.content}
                    <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/90 to-transparent pointer-events-none" />
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-3 mt-3 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <div className="flex items-center gap-2">
                    <span>{chunk.tokenCount} tokens</span>
                    <span>•</span>
                    <span>Offsets: [{chunk.offsetStart}-{chunk.offsetEnd}]</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectModalChunk(chunk);
                    }}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-cyan-300 transition-colors"
                    title="Inspect Vector Embeddings & Metadata"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl overflow-hidden shadow-glass">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Chunk ID</th>
                  <th className="py-3 px-4">Document Source</th>
                  <th className="py-3 px-4">Cosine Similarity</th>
                  <th className="py-3 px-4">Tokens</th>
                  <th className="py-3 px-4">Offsets</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredChunks.map((chunk) => {
                  const score = chunk.fusedScore ?? chunk.similarityScore;
                  const scoreColor = getScoreColor(score);

                  return (
                    <tr
                      key={chunk.id}
                      onClick={() => onSelectChunk(chunk)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-cyan-400">#{chunk.rank || '-'}</td>
                      <td className="py-3 px-4 text-slate-300 font-semibold">{chunk.id}</td>
                      <td className="py-3 px-4 text-slate-400 max-w-xs truncate">{chunk.docSource}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${scoreColor.split(' ')[0]}`}>{score.toFixed(3)}</span>
                          <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div className={`h-full ${scoreColor.split(' ')[1]}`} style={{ width: `${score * 100}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-400">{chunk.tokenCount}</td>
                      <td className="py-3 px-4 text-slate-500">[{chunk.offsetStart}, {chunk.offsetEnd}]</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectModalChunk(chunk);
                          }}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] transition-colors"
                        >
                          Payload
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vector Metadata Modal / Drawer */}
      {inspectModalChunk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#111827] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-slate-100 text-sm font-mono">
                    Chunk Payload & Vector Drawer: {inspectModalChunk.id}
                  </h3>
                  <span className="text-xs text-slate-400 font-sans">{inspectModalChunk.docSource}</span>
                </div>
              </div>
              <button
                onClick={() => setInspectModalChunk(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Embedding Dimensions Preview & Heatmap */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 font-mono">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>1536-Dimensional Dense Embedding Slice (16-Dim Preview)</span>
              </h5>

              {/* Heatmap Grid */}
              <div className="grid grid-cols-8 gap-1 p-2 bg-slate-950 rounded-xl border border-slate-800">
                {inspectModalChunk.embeddingDimensions.map((dim, i) => {
                  const normalized = Math.min(1, Math.max(0, (dim + 0.15) / 0.3));
                  return (
                    <div
                      key={i}
                      className="p-1.5 rounded text-center font-mono text-[9px] border transition-transform hover:scale-105"
                      style={{
                        backgroundColor: `rgba(6, 182, 212, ${0.1 + normalized * 0.7})`,
                        borderColor: `rgba(6, 182, 212, 0.4)`,
                        color: normalized > 0.5 ? '#FFFFFF' : '#94A3B8'
                      }}
                      title={`Dim [${i}]: ${dim}`}
                    >
                      {dim.toFixed(3)}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metadata Payload JSON */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-300 font-mono">Metadata Payload</h5>
              <div className="bg-black/70 p-3 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto">
                <pre>{JSON.stringify({
                  chunkId: inspectModalChunk.id,
                  documentSource: inspectModalChunk.docSource,
                  tokenCount: inspectModalChunk.tokenCount,
                  characterOffsets: {
                    start: inspectModalChunk.offsetStart,
                    end: inspectModalChunk.offsetEnd
                  },
                  scores: {
                    cosineSimilarity: inspectModalChunk.similarityScore,
                    graphRelevance: inspectModalChunk.graphRelevanceScore,
                    fusedScore: inspectModalChunk.fusedScore
                  },
                  metadata: inspectModalChunk.metadata
                }, null, 2)}</pre>
              </div>
            </div>

            {/* Full Chunk Text */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-300 font-mono">Decoded Chunk Text</h5>
              <div className="bg-black/50 p-3 rounded-xl border border-slate-800 text-xs font-mono text-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                {inspectModalChunk.content}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
