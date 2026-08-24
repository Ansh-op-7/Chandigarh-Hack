import React, { useMemo } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  Node, 
  Edge,
  MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import { PropagationNode } from '../services/api';

interface PropagationGraphProps {
  nodes: PropagationNode[];
}

export const PropagationGraph: React.FC<PropagationGraphProps> = ({ nodes }) => {
  // Generate React Flow elements dynamically from databases propagation nodes list
  const { flowNodes, flowEdges } = useMemo(() => {
    if (!nodes || nodes.length === 0) {
      return { flowNodes: [], flowEdges: [] };
    }

    // Sort chronologically by timestamp
    const sortedNodes = [...nodes].sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const fNodes: Node[] = [];
    const fEdges: Edge[] = [];

    // Layout configuration: horizontal spacing
    // We space nodes along X axis, and fluctuate Y axis to create a nice web look
    sortedNodes.forEach((node, idx) => {
      let x = 80 + idx * 220;
      let y = 180; // center line

      if (idx > 0) {
        // Vary Y values for subsequent nodes to avoid straight overlap
        y = idx % 2 === 0 ? 100 : 260;
      }

      const isSource = node.source_type === 'SOURCE';
      const isAmplifier = node.source_type === 'AMPLIFIER';

      let borderColor = 'border-cyan-500';
      let titleBg = 'bg-cyan-950/40 text-cyan-300';
      if (isSource) {
        borderColor = 'border-red-500 shadow-lg shadow-red-950/20';
        titleBg = 'bg-red-950/50 text-red-400';
      } else if (isAmplifier) {
        borderColor = 'border-amber-500';
        titleBg = 'bg-amber-950/40 text-amber-300';
      }

      const formattedDate = new Date(node.timestamp).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      fNodes.push({
        id: node.id.toString(),
        type: 'default',
        position: { x, y },
        data: {
          label: (
            <div className="flex flex-col text-left gap-1 font-sans">
              <div className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-current ${titleBg} self-start mb-1`}>
                {node.source_type}
              </div>
              <div className="font-bold text-sm text-slate-100">{node.platform}</div>
              <div className="text-[10px] text-slate-400 truncate max-w-[180px]">{node.url}</div>
              <div className="text-[9px] text-slate-500 font-mono mt-1">{formattedDate}</div>
              <div className="flex justify-between items-center mt-1 pt-1 border-t border-slate-800 text-[10px] font-mono">
                <span className="text-slate-400">Match:</span>
                <span className="text-cyan-400 font-bold">{Math.round(node.similarity_score * 100)}%</span>
              </div>
            </div>
          )
        },
        className: `border-2 ${borderColor} rounded-xl bg-[#0d1322] p-3 text-slate-200 shadow-md max-w-[210px]`,
        style: { width: 210 }
      });

      // Connect node with previous node
      if (idx > 0) {
        const sourceId = sortedNodes[idx - 1].id.toString();
        const targetId = node.id.toString();
        fEdges.push({
          id: `edge-${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          animated: isAmplifier || node.similarity_score > 0.95,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 15,
            height: 15,
            color: isAmplifier ? '#f59e0b' : '#00d2ff'
          },
          style: { 
            stroke: isAmplifier ? '#f59e0b' : '#00d2ff',
            strokeWidth: 2
          }
        });
      }
    });

    return { flowNodes: fNodes, flowEdges: fEdges };
  }, [nodes]);

  return (
    <div className="w-full h-[400px] bg-[#05080f] rounded-xl border border-slate-800 relative overflow-hidden">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        fitView
        attributionPosition="bottom-right"
      >
        <Background color="#1e293b" gap={16} size={1} />
        <Controls showInteractive={false} className="bg-slate-900 border border-slate-800 text-slate-200 fill-current" />
      </ReactFlow>
      <div className="absolute top-3 left-3 bg-[#0d1322]/80 px-3 py-1.5 rounded-lg border border-slate-800 text-[10px] font-mono text-slate-400 space-y-1 z-10">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-500"></span>
          <span>Original Origin Node</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-cyan-500"></span>
          <span>Verified Duplicate (pHash Match)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-amber-500 rounded-full"></span>
          <span>Amplifier Platform (Re-Upload)</span>
        </div>
      </div>
    </div>
  );
};
