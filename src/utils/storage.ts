import type { Node, Edge } from 'reactflow';

interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  lastSaved: string;
}

const STORAGE_KEY = 'canvas_v1';

export function loadCanvas(): CanvasState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CanvasState;
  } catch {
    // Corrupted data — reset and start fresh
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveCanvas(nodes: Node[], edges: Edge[]): void {
  const state: CanvasState = {
    nodes,
    edges,
    lastSaved: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearCanvas(): void {
  localStorage.removeItem(STORAGE_KEY);
}
