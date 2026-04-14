'use client';

const PALETTE_NODES = [
  { nodeType: 'client', icon: '💻', label: 'Client' },
  { nodeType: 'loadBalancer', icon: '⚖️', label: 'Load Balancer' },
  { nodeType: 'apiServer', icon: '🖥️', label: 'API Server' },
  { nodeType: 'cache', icon: '⚡', label: 'Cache' },
  { nodeType: 'database', icon: '🗄️', label: 'Database' },
  { nodeType: 'cdn', icon: '🌐', label: 'CDN' },
];

export function NodePalette() {
  const onDragStart = (e: React.DragEvent, nodeType: string) => {
    e.dataTransfer.setData('application/reactflow', nodeType);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-48 bg-white border-r border-gray-200 p-3 flex flex-col gap-2">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        Components
      </p>
      {PALETTE_NODES.map(({ nodeType, icon, label }) => (
        <div
          key={nodeType}
          draggable
          onDragStart={(e) => onDragStart(e, nodeType)}
          className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg cursor-grab active:cursor-grabbing hover:bg-gray-100 hover:border-gray-300 transition-colors select-none"
        >
          <span className="text-lg">{icon}</span>
          <span className="text-xs font-medium text-gray-700">{label}</span>
        </div>
      ))}
      <p className="text-xs text-gray-400 mt-2">Drag onto canvas →</p>
    </div>
  );
}
