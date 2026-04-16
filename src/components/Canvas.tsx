'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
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
import { useAIConfig } from '@/hooks/useAIConfig';
import { analyzeDiagram } from '@/utils/analyze';
import { analyzeStream } from '@/lib/ai-client';
import { SCENARIOS } from '@/data/scenarios';
import { SettingsPanel } from './SettingsPanel';

// Defined OUTSIDE component — prevents infinite re-render loop (React Flow v11 requirement)
const nodeTypes = {
  arch: ArchNode,
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
  _isDiagram?: boolean;
}

const MAX_MESSAGES = 10;

function trimMessages(msgs: Message[]): Message[] {
  if (msgs.length <= MAX_MESSAGES) return msgs;
  // Keep messages[0] (diagram sentinel), drop oldest non-diagram pair
  const sentinel = msgs[0];
  const rest = msgs.slice(1);
  // Drop the oldest two (one user turn + one assistant turn)
  return [sentinel, ...rest.slice(2)];
}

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

  const [scenarioId, setScenarioId] = useState('url-shortener');
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamedText, setStreamedText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showPanel, setShowPanel] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [feedbackLog, setFeedbackLog] = useState<{ helpful: boolean; ts: string }[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const aiConfig = useAIConfig();

  // Reset conversation when scenario changes
  useEffect(() => {
    setMessages([]);
    setStreamedText('');
    setShowPanel(false);
  }, [scenarioId]);

  const runAnalysis = useCallback(
    async (msgs: Message[], sid: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setStreamedText('');

      let fullText = '';
      try {
        for await (const chunk of analyzeStream(msgs, sid, aiConfig, controller.signal)) {
          if (controller.signal.aborted) break;
          if ('error' in chunk) {
            if (chunk.error === 'context_window_exceeded') {
              setStreamedText('Conversation too long — click Reset to start fresh.');
              setMessages([]);
            } else {
              setStreamedText(chunk.error);
            }
            setIsStreaming(false);
            return;
          }
          if ('done' in chunk) {
            const assistantMsg: Message = { role: 'assistant', content: fullText };
            setMessages((prev) => trimMessages([...prev, assistantMsg]));
            setStreamedText('');
            setIsStreaming(false);
            return;
          }
          fullText += chunk.text;
          setStreamedText(fullText);
        }
      } catch {
        // Fallback to rule-based on unexpected error
        const fallbackItems = analyzeDiagram(nodes, edges);
        const fallbackText = fallbackItems
          .map((c) => `**${c.title}**\n${c.body}`)
          .join('\n\n');
        setStreamedText(fallbackText);
      }
      setIsStreaming(false);
    },
    [nodes, edges, aiConfig]
  );

  const handleAnalyze = useCallback(() => {
    if (isStreaming) return;

    if (nodes.length === 0) {
      setStreamedText('Add components to your diagram first.');
      setShowPanel(true);
      return;
    }

    if (nodes.length > 50) {
      setStreamedText('Large diagram — response may be slower. Analyzing...');
    }

    // Build diagram sentinel message (messages[0])
    const diagramMsg: Message = {
      role: 'user',
      content: `Diagram JSON:\n${JSON.stringify({ nodes, edges })}`,
      _isDiagram: true,
    };

    setMessages([diagramMsg]);
    setShowPanel(true);
    setFeedbackGiven(false);

    runAnalysis([diagramMsg], scenarioId);
  }, [isStreaming, nodes, edges, scenarioId, runAnalysis]);

  const handleSendFollowUp = useCallback(
    (question: string) => {
      if (isStreaming) return;
      const userMsg: Message = { role: 'user', content: question };
      const updatedMessages = trimMessages([...messages, userMsg]);
      setMessages(updatedMessages);
      runAnalysis(updatedMessages, scenarioId);
    },
    [isStreaming, messages, scenarioId, runAnalysis]
  );

  const handleHelpful = (helpful: boolean) => {
    setFeedbackGiven(true);
    const entry = { helpful, ts: new Date().toISOString() };
    const log = [...feedbackLog, entry];
    setFeedbackLog(log);
    try {
      localStorage.setItem('feedback_v1', JSON.stringify(log));
    } catch {
      // localStorage unavailable — ignore
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
  };

  const handleClear = () => {
    abortRef.current?.abort();
    clearAll();
    setMessages([]);
    setStreamedText('');
    setShowPanel(false);
  };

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

  const selectedScenario = SCENARIOS[scenarioId];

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
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded border-0 focus:outline-none focus:ring-1 focus:ring-indigo-300 cursor-pointer"
            >
              {Object.values(SCENARIOS).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} · {s.targetScale}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleClear}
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
              onClick={() => setShowSettings(true)}
              title="AI Settings"
              className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
            >
              ⚙
            </button>
            <button
              onClick={handleAnalyze}
              disabled={!canAnalyze || isStreaming}
              title={
                !canAnalyze
                  ? 'Add at least 2 connected components to analyze'
                  : isStreaming
                  ? 'Analyzing...'
                  : ''
              }
              className="text-xs font-medium px-4 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isStreaming ? 'Analyzing...' : 'Analyze Design'}
            </button>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div className="flex-1 relative" onDrop={onDrop} onDragOver={onDragOver}>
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
                Connect at least 2 components to analyze
              </p>
            </div>
          )}

          {/* Large diagram warning */}
          {nodes.length > 50 && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none">
              <p className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full shadow border border-amber-200">
                Large diagram — response may be slower
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Settings modal */}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}

      {/* Right: Critique Panel */}
      {showPanel && (
        <CritiquePanel
          streamedText={streamedText}
          isStreaming={isStreaming}
          messages={messages}
          onSendFollowUp={handleSendFollowUp}
          onHelpful={handleHelpful}
          feedbackGiven={feedbackGiven}
        />
      )}
    </div>
  );
}
