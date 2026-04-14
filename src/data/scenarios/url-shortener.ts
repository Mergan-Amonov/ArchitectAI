export const URL_SHORTENER_SCENARIO = {
  id: 'url-shortener',
  title: 'URL Shortener',
  description: 'Design a URL shortening service that handles 10M requests/day',
  requirements: [
    '10 million redirects per day (~115 req/s average, ~500 req/s peak)',
    'Sub-100ms redirect latency',
    'URLs must never collide',
    'Service must handle traffic spikes (viral links)',
  ],
  nodes: [
    { id: 'client', label: 'Client', nodeType: 'client' },
    { id: 'loadBalancer', label: 'Load Balancer', nodeType: 'loadBalancer' },
    { id: 'apiServer', label: 'API Server', nodeType: 'apiServer' },
    { id: 'cache', label: 'Redis Cache', nodeType: 'cache' },
    { id: 'database', label: 'PostgreSQL DB', nodeType: 'database' },
    { id: 'cdn', label: 'CDN', nodeType: 'cdn' },
  ],
} as const;
