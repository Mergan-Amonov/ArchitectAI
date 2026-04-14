'use client';

import { Handle, Position } from 'reactflow';

const NODE_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  client: { icon: '💻', label: 'Client', color: 'bg-blue-50 border-blue-300' },
  loadBalancer: { icon: '⚖️', label: 'Load Balancer', color: 'bg-green-50 border-green-300' },
  apiServer: { icon: '🖥️', label: 'API Server', color: 'bg-purple-50 border-purple-300' },
  cache: { icon: '⚡', label: 'Cache', color: 'bg-yellow-50 border-yellow-300' },
  database: { icon: '🗄️', label: 'Database', color: 'bg-orange-50 border-orange-300' },
  cdn: { icon: '🌐', label: 'CDN', color: 'bg-teal-50 border-teal-300' },
};

interface ArchNodeData {
  nodeType: string;
  label: string;
}

export function ArchNode({ data }: { data: ArchNodeData }) {
  const config = NODE_CONFIG[data.nodeType] ?? {
    icon: '📦',
    label: data.label,
    color: 'bg-gray-50 border-gray-300',
  };

  return (
    <div
      className={`px-4 py-3 rounded-lg border-2 shadow-sm min-w-[120px] text-center ${config.color}`}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      <div className="text-2xl mb-1">{config.icon}</div>
      <div className="text-xs font-semibold text-gray-700">{data.label || config.label}</div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}
