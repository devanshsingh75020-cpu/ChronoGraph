import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  Search,
  Info,
  X,
  ExternalLink,
  Code,
  FileText,
  Lightbulb,
  Building2,
  User,
  Activity
} from 'lucide-react';
import { GraphNode, GraphEdge, EntityType, RelationType } from '../types/rag';

interface KnowledgeGraphVisualizerProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedNodeId: string | null;
  onSelectNode: (node: GraphNode | null) => void;
}

const ENTITY_CONFIG: Record<EntityType, { color: string; bg: string; border: string; icon: React.ElementType }> = {
  Code: { color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.15)', border: '#06B6D4', icon: Code },
  Concept: { color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.15)', border: '#8B5CF6', icon: Lightbulb },
  Document: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)', border: '#10B981', icon: FileText },
  Organization: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)', border: '#F59E0B', icon: Building2 },
  Person: { color: '#F43F5E', bg: 'rgba(244, 63, 94, 0.15)', border: '#F43F5E', icon: User }
};

const ALL_NODE_TYPES: EntityType[] = ['Technology', 'Initiative', 'Product', 'Company', 'Person'];
const ALL_RELATIONS: RelationType[] = ['DEPENDS_ON', 'IMPORTS', 'EXTENDS', 'REFERENCES', 'MENTIONS'];

export const KnowledgeGraphVisualizer: React.FC<KnowledgeGraphVisualizerProps> = ({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Filters
  const [activeNodeTypes, setActiveNodeTypes] = useState<Set<EntityType>>(new Set(ALL_NODE_TYPES));
  const [activeRelations, setActiveRelations] = useState<Set<RelationType>>(new Set(ALL_RELATIONS));
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);

  // Filtered nodes and edges
  const filteredData = useMemo(() => {
    const validNodes = nodes.filter(n => {
      const typeMatch = activeNodeTypes.has(n.type);
      const searchMatch = !searchQuery || n.label.toLowerCase().includes(searchQuery.toLowerCase());
      return typeMatch && searchMatch;
    });

    const validNodeIds = new Set(validNodes.map(n => n.id));

    const validEdges = edges.filter(e => {
      const srcId = typeof e.source === 'object' ? (e.source as GraphNode).id : e.source;
      const tgtId = typeof e.target === 'object' ? (e.target as GraphNode).id : e.target;
      return activeRelations.has(e.relationship) && validNodeIds.has(srcId) && validNodeIds.has(tgtId);
    });

    return { nodes: validNodes, edges: validEdges };
  }, [nodes, edges, activeNodeTypes, activeRelations, searchQuery]);

  // Selected node object
  const activeNode = useMemo(() => {
    return nodes.find(n => n.id === selectedNodeId) || null;
  }, [nodes, selectedNodeId]);

  // Connected edges for active node
  const activeNodeEdges = useMemo(() => {
    if (!activeNode) return [];
    return edges.filter(e => {
      const srcId = typeof e.source === 'object' ? (e.source as GraphNode).id : e.source;
      const tgtId = typeof e.target === 'object' ? (e.target as GraphNode).id : e.target;
      return srcId === activeNode.id || tgtId === activeNode.id;
    });
  }, [activeNode, edges]);

  // Toggle filter helpers
  const toggleNodeType = (type: EntityType) => {
    setActiveNodeTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const toggleRelation = (rel: RelationType) => {
    setActiveRelations(prev => {
      const next = new Set(prev);
      if (next.has(rel)) {
        if (next.size > 1) next.delete(rel);
      } else {
        next.add(rel);
      }
      return next;
    });
  };

  // D3 Graph Simulation & Rendering
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = 520;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Defs for arrow markers and glow filters
    const defs = svg.append('defs');

    // Arrow markers
    ['DEPENDS_ON', 'IMPORTS', 'EXTENDS', 'REFERENCES', 'MENTIONS'].forEach(rel => {
      defs.append('marker')
        .attr('id', `arrow-${rel}`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 22)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', rel === 'DEPENDS_ON' ? '#06B6D4' : rel === 'IMPORTS' ? '#8B5CF6' : '#64748B');
    });

    // Deep clones to prevent d3 mutability issues
    const simulationNodes = filteredData.nodes.map(d => ({ ...d }));
    const simulationEdges = filteredData.edges.map(d => ({ ...d }));

    // Container Group for zoom/pan
    const g = svg.append('g').attr('class', 'graph-container');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomTransform(event.transform);
      });

    svg.call(zoom);

    // Force simulation
    const simulation = d3.forceSimulation(simulationNodes as d3.SimulationNodeDatum[])
      .force('link', d3.forceLink(simulationEdges).id((d: any) => d.id).distance(110))
      .force('charge', d3.forceManyBody().strength(-240))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    // Render Edges
    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(simulationEdges)
      .enter()
      .append('line')
      .attr('stroke', (d: any) => {
        if (d.relationship === 'DEPENDS_ON') return '#06B6D4';
        if (d.relationship === 'IMPORTS') return '#8B5CF6';
        if (d.relationship === 'EXTENDS') return '#10B981';
        return '#475569';
      })
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', (d: any) => (d.relationship === 'DEPENDS_ON' ? 2 : 1.5))
      .attr('stroke-dasharray', (d: any) => (d.relationship === 'REFERENCES' ? '4,4' : 'none'))
      .attr('marker-end', (d: any) => `url(#arrow-${d.relationship})`);

    // Edge Labels
    const edgeLabels = g.append('g')
      .attr('class', 'edge-labels')
      .selectAll('text')
      .data(simulationEdges)
      .enter()
      .append('text')
      .attr('font-size', '9px')
      .attr('font-family', 'monospace')
      .attr('fill', '#94A3B8')
      .attr('text-anchor', 'middle')
      .text((d: any) => d.relationship);

    // Drag behavior
    const drag = d3.drag<SVGGElement, any>()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    // Render Nodes Group
    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(simulationNodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .call(drag as any)
      .on('click', (_event, d: any) => {
        const originalNode = nodes.find(n => n.id === d.id);
        onSelectNode(originalNode || null);
      });

    // Outer Circle Glow (for selected or hovered)
    node.append('circle')
      .attr('r', (d: any) => (d.id === selectedNodeId ? 22 : 16))
      .attr('fill', (d: any) => ENTITY_CONFIG[d.type as EntityType]?.bg || 'rgba(6, 182, 212, 0.2)')
      .attr('stroke', (d: any) => (d.id === selectedNodeId ? '#F43F5E' : ENTITY_CONFIG[d.type as EntityType]?.border || '#06B6D4'))
      .attr('stroke-width', (d: any) => (d.id === selectedNodeId ? 3 : 1.5))
      .attr('cursor', 'pointer')
      .attr('class', 'transition-all');

    // Inner icon / dot
    node.append('circle')
      .attr('r', 5)
      .attr('fill', (d: any) => ENTITY_CONFIG[d.type as EntityType]?.color || '#06B6D4');

    // Node Text Labels
    node.append('text')
      .attr('dy', 28)
      .attr('text-anchor', 'middle')
      .attr('font-size', '11px')
      .attr('font-family', 'sans-serif')
      .attr('font-weight', '500')
      .attr('fill', (d: any) => (d.id === selectedNodeId ? '#38BDF8' : '#F1F5F9'))
      .text((d: any) => d.label)
      .attr('pointer-events', 'none');

    // Simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      edgeLabels
        .attr('x', (d: any) => (d.source.x + d.target.x) / 2)
        .attr('y', (d: any) => (d.source.y + d.target.y) / 2 - 3);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [filteredData, selectedNodeId, onSelectNode, nodes]);

  // Zoom controls
  const handleZoom = (factor: number) => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(300).call(d3.zoom<SVGSVGElement, unknown>().scaleBy as any, factor);
  };

  const handleResetZoom = () => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition().duration(400).call(d3.zoom<SVGSVGElement, unknown>().transform as any, d3.zoomIdentity);
  };

  return (
    <div className="space-y-4">
      {/* Visualizer Header & Controls */}
      <div className="bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-100 text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-400" />
              <span>Neo4j Knowledge Graph Traversal Visualizer</span>
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800 font-mono">
              {filteredData.nodes.length} Nodes • {filteredData.edges.length} Edges
            </span>
          </div>

          {/* Quick Node Search */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search graph entities..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-400 font-mono"
            />
          </div>
        </div>

        {/* Filter Badges: Node Types & Relations */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/60 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400 font-mono mr-1">
            <Filter className="w-3.5 h-3.5 text-cyan-400" />
            <span>Entities:</span>
          </div>

          {ALL_NODE_TYPES.map(type => {
            const isSelected = activeNodeTypes.has(type);
            const cfg = ENTITY_CONFIG[type];
            return (
              <button
                key={type}
                onClick={() => toggleNodeType(type)}
                style={{
                  borderColor: isSelected ? cfg.border : 'rgba(51, 65, 85, 0.4)',
                  backgroundColor: isSelected ? cfg.bg : 'transparent',
                  color: isSelected ? cfg.color : '#64748B'
                }}
                className="px-2.5 py-1 rounded-lg border font-mono transition-all text-[11px] flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                <span>{type}</span>
              </button>
            );
          })}

          <div className="hidden lg:block h-4 w-[1px] bg-slate-800 mx-2" />

          <div className="flex items-center gap-1.5 text-slate-400 font-mono mr-1">
            <span>Relations:</span>
          </div>

          {ALL_RELATIONS.map(rel => {
            const isSelected = activeRelations.has(rel);
            return (
              <button
                key={rel}
                onClick={() => toggleRelation(rel)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                  isSelected
                    ? 'bg-slate-800 text-slate-200 border-slate-600'
                    : 'bg-transparent text-slate-600 border-slate-800'
                }`}
              >
                {rel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Canvas & Detail Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Canvas Area (8 or 12 cols) */}
        <div
          ref={containerRef}
          className={`relative bg-[#0B0F17] border border-slate-800/80 rounded-2xl overflow-hidden shadow-inner h-[520px] ${
            activeNode ? 'lg:col-span-8' : 'lg:col-span-12'
          } transition-all`}
        >
          {/* Zoom & Canvas Toolset */}
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-xl backdrop-blur-md shadow-md">
            <button
              onClick={() => handleZoom(1.25)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleZoom(0.8)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1.5 rounded-lg text-slate-300 hover:text-purple-400 hover:bg-slate-800 transition-colors"
              title="Fit & Center Graph"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* SVG Canvas */}
          <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Watermark / Legend in corner */}
          <div className="absolute bottom-3 left-4 pointer-events-none text-[10px] font-mono text-slate-500 bg-slate-950/60 px-2.5 py-1 rounded-lg backdrop-blur-sm border border-slate-900">
            Click node to inspect attributes • Drag to reposition • Scroll to zoom
          </div>
        </div>

        {/* Node Detail Drawer Panel (4 cols when active) */}
        {activeNode && (
          <div className="lg:col-span-4 bg-[#111827]/90 border border-slate-800/80 rounded-2xl p-4 shadow-glass h-[520px] overflow-y-auto space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Drawer Header */}
              <div className="flex items-start justify-between pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-bold"
                    style={{
                      backgroundColor: ENTITY_CONFIG[activeNode.type]?.bg,
                      color: ENTITY_CONFIG[activeNode.type]?.color
                    }}
                  >
                    {activeNode.type[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-100 font-sans">
                      {activeNode.label}
                    </h4>
                    <span className="text-[11px] font-mono text-cyan-400">
                      Entity Type: {activeNode.type}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onSelectNode(null)}
                  className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Node Stats Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Node Degree</span>
                  <span className="text-sm font-bold text-cyan-400">{activeNode.degree} Edges</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Hop Distance</span>
                  <span className="text-sm font-bold text-purple-400">{activeNode.hopDistance} Hops</span>
                </div>
              </div>

              {/* Node Properties */}
              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-slate-300 font-sans flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Entity Attributes</span>
                </h5>

                <div className="space-y-1.5 text-xs font-mono bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  {activeNode.properties.filepath && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500">File:</span>
                      <span className="text-cyan-300 text-right truncate">{activeNode.properties.filepath}</span>
                    </div>
                  )}

                  {activeNode.properties.module && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500">Module:</span>
                      <span className="text-purple-300 text-right">{activeNode.properties.module}</span>
                    </div>
                  )}

                  {activeNode.properties.lines && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500">Lines:</span>
                      <span className="text-emerald-300">{activeNode.properties.lines}</span>
                    </div>
                  )}

                  {activeNode.properties.confidence && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500">Confidence:</span>
                      <span className="text-amber-300">{(activeNode.properties.confidence * 100).toFixed(0)}%</span>
                    </div>
                  )}

                  {activeNode.properties.summary && (
                    <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 font-sans leading-relaxed">
                      {activeNode.properties.summary}
                    </div>
                  )}
                </div>
              </div>

              {/* Connected Relationships List */}
              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-slate-300 font-sans">
                  Connected Relational Edges ({activeNodeEdges.length})
                </h5>

                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {activeNodeEdges.map((edge) => {
                    const srcId = typeof edge.source === 'object' ? (edge.source as GraphNode).id : edge.source;
                    const isOutgoing = srcId === activeNode.id;
                    const otherNodeId = isOutgoing
                      ? typeof edge.target === 'object' ? (edge.target as GraphNode).id : edge.target
                      : srcId;
                    const otherNode = nodes.find(n => n.id === otherNodeId);

                    return (
                      <div
                        key={edge.id}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs font-mono flex items-center justify-between"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span className={`text-[10px] px-1.5 py-0.2 rounded ${isOutgoing ? 'bg-cyan-950 text-cyan-400' : 'bg-purple-950 text-purple-400'}`}>
                            {isOutgoing ? 'OUT' : 'IN'}
                          </span>
                          <span className="text-slate-300 truncate">{edge.relationship}</span>
                        </div>
                        <span className="text-[11px] text-cyan-300 font-sans truncate max-w-[100px]">
                          {otherNode?.label || otherNodeId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/60 text-[11px] font-mono text-slate-500 flex items-center justify-between">
              <span>Node ID: {activeNode.id}</span>
              <span className="text-cyan-400">Validated</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
