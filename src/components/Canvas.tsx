'use client';

import { useCallback, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { ArchNode } from './nodes/ArchNode';
import { NodePalette } from './NodePalette';
import { CritiquePanel } from './CritiquePanel';
import { useCanvas } from '@/hooks/useCanvas';
import { analyzeDiagram, type CritiqueItem } from '@/utils/analyze';

// Defined OUTSIDE component — prevents infinite re-render loop (React Flow v11 requirement)
const nodeTypes = {
  arch: ArchNode,
};

export function Canvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onInit,
    addNode,
    clearAll,
    canAnalyze,
  } = useCanvas();

  const [critiques, setCritiques] = useState<CritiqueItem[]>([]);
  const [showCritique, setShowCritique] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [feedbackLog, setFeedbackLog] = useState<{ helpful: boolean; ts: string }[]>([]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const nodeType = e.dataTransfer.getData('application/reactflow');
      if (!nodeType) return;
      addNode(nodeType, e.clientX, e.clientY);
    },
    [addNode]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleAnalyze = () => {
    const result = analyzeDiagram(nodes, edges);
    setCritiques(result);
    setShowCritique(true);
    setFeedbackGiven(false);
  };

  const handleHelpful = (helpful: boolean) => {
    const entry = { helpful, ts: new Date().toISOString() };
    setFeedbackGiven(true);
    const log = [...feedbackLog, entry];
    setFeedbackLog(log);
    try {
      localStorage.setItem('feedback_v1', JSON.stringify(log));
    } catch {
      // localStorage full or unavailable — ignore
    }
  };

  const handleShare = () => {
    navigator.clipboard
      .writeText(window.location.href)
      .catch(() => {
        // Clipboard API not available (http://localhost) — ignore
      });
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left: Node Palette */}
      <NodePalette />

      {/* Center: Canvas */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-800">ArchitectAI</span>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
              URL Shortener · 10M req/day
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={clearAll}
              className="text-xs text-gray-500 hover:text-red-500 px-2 py-1 rounded hover:bg-red-50 transition-colors"
            >
              Clear
            </button>
            <button
              onClick={handleShare}
              className="text-xs text-gray-600 px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 transition-colors"
            >
              Share
            </button>
            <button
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              title={!canAnalyze ? 'Add at least 2 connected components to analyze' : ''}
              className="text-xs font-medium px-4 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Analyze Design
            </button>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div className="flex-1" onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={onInit}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode="Delete"
          >
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#e5e7eb" />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>

          {/* Empty state overlay */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-400">
                <p className="text-4xl mb-3">🏗️</p>
                <p className="text-sm font-medium">Drag components from the left panel</p>
                <p className="text-xs mt-1">to start building your architecture</p>
              </div>
            </div>
          )}

          {/* Analyze hint */}
          {nodes.length >= 1 && !canAnalyze && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
              <p className="text-xs text-gray-500 bg-white px-3 py-1.5 rounded-full shadow border border-gray-200">
                Add at least 2 connected components to analyze
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Critique Panel */}
      {showCritique && (
        <CritiquePanel
          critiques={critiques}
          onHelpful={handleHelpful}
          feedbackGiven={feedbackGiven}
        />
      )}
    </div>
  );
}
