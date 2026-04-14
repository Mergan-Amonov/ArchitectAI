'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type ReactFlowInstance,
} from 'reactflow';
import { loadCanvas, saveCanvas } from '@/utils/storage';

export function useCanvas() {
  // Read localStorage once before first render (no flash on hydration)
  const saved = typeof window !== 'undefined' ? loadCanvas() : null;
  const [nodes, setNodes, onNodesChange] = useNodesState(saved?.nodes ?? []);
  const [edges, setEdges, onEdgesChange] = useEdgesState(saved?.edges ?? []);
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null);

  // Debounced save to localStorage on every change
  useEffect(() => {
    const timeout = setTimeout(() => {
      saveCanvas(nodes, edges);
    }, 500);
    return () => clearTimeout(timeout);
  }, [nodes, edges]);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfInstanceRef.current = instance;
  }, []);

  const addNode = useCallback(
    (nodeType: string, clientX: number, clientY: number) => {
      if (!rfInstanceRef.current) return;
      const position = rfInstanceRef.current.screenToFlowPosition({
        x: clientX,
        y: clientY,
      });
      const id = `${nodeType}-${Date.now()}`;
      setNodes((nds) => [
        ...nds,
        {
          id,
          type: 'arch',
          position,
          data: { nodeType, label: nodeType.replace(/([A-Z])/g, ' $1').trim() },
        },
      ]);
    },
    [setNodes]
  );

  const clearAll = useCallback(() => {
    setNodes([]);
    setEdges([]);
  }, [setNodes, setEdges]);

  // Can analyze if ≥2 nodes and ≥1 edge
  const canAnalyze = nodes.length >= 2 && edges.length >= 1;

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onInit,
    addNode,
    clearAll,
    canAnalyze,
  };
}
