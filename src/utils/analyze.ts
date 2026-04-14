import type { Node, Edge } from 'reactflow';

export interface CritiqueItem {
  section: 'SCALABILITY' | 'SECURITY' | 'COST_ESTIMATE' | 'SUMMARY';
  title: string;
  body: string;
  severity: 'warning' | 'info' | 'success';
}

export function analyzeDiagram(nodes: Node[], edges: Edge[]): CritiqueItem[] {
  const nodeTypes = new Set(nodes.map((n) => n.type as string));
  const critiques: CritiqueItem[] = [];

  // --- SCALABILITY ---
  if (!nodeTypes.has('loadBalancer')) {
    critiques.push({
      section: 'SCALABILITY',
      title: 'Missing: Load Balancer',
      body:
        'Your API Server has no load balancer in front of it — zero horizontal scaling. ' +
        'At 10M req/day (~115 req/s peak), a single server becomes a bottleneck around ~500 req/s. ' +
        'Add a Load Balancer to distribute traffic across multiple API Server instances.',
      severity: 'warning',
    });
  }

  if (!nodeTypes.has('cdn')) {
    critiques.push({
      section: 'SCALABILITY',
      title: 'No CDN layer',
      body:
        'Static assets and redirect responses served from your origin on every request. ' +
        'A CDN would cache short URLs and serve them from edge locations, reducing latency and server load by 60-80%.',
      severity: 'warning',
    });
  }

  // --- SECURITY ---
  if (!nodeTypes.has('loadBalancer') && !nodeTypes.has('apiServer')) {
    critiques.push({
      section: 'SECURITY',
      title: 'No rate limiting layer detected',
      body:
        'Direct Client → Database exposure is a critical security risk. ' +
        'Add an API Server layer to validate requests, enforce rate limits, and prevent brute-force URL enumeration.',
      severity: 'warning',
    });
  } else if (!nodeTypes.has('loadBalancer')) {
    critiques.push({
      section: 'SECURITY',
      title: 'Rate limiting missing',
      body:
        'No rate limiting node detected. A direct Client → API Server connection allows ' +
        'brute-force short URL generation attacks. Add an API Gateway or rate limiter layer.',
      severity: 'warning',
    });
  }

  if (!nodeTypes.has('cache')) {
    critiques.push({
      section: 'SECURITY',
      title: 'No caching layer',
      body:
        'Every redirect hits your database. At 10M req/day, this creates unnecessary DB load. ' +
        'A Redis cache layer stores popular short URLs in memory — 95%+ cache hit rate for popular links.',
      severity: 'info',
    });
  }

  // --- If design looks solid (has LB + cache) ---
  if (nodeTypes.has('loadBalancer') && nodeTypes.has('cache') && nodeTypes.has('apiServer')) {
    critiques.push({
      section: 'SUMMARY',
      title: 'Solid architecture!',
      body:
        'Your design covers the key components for a scalable URL shortener. ' +
        'Load balancer for horizontal scaling, cache for fast redirects, API server for business logic. ' +
        'Next: consider read replicas for the DB and a CDN for global latency.',
      severity: 'success',
    });
  }

  // --- COST ESTIMATE (always shown) ---
  const costItems: string[] = [];
  if (nodeTypes.has('loadBalancer')) costItems.push('Load Balancer (ALB): ~$18/mo');
  if (nodeTypes.has('apiServer')) costItems.push('API Server (t3.medium): ~$30/mo');
  if (nodeTypes.has('cache')) costItems.push('Redis Cache (cache.t3.micro): ~$15/mo');
  if (nodeTypes.has('database')) costItems.push('PostgreSQL DB (RDS t3.micro): ~$15/mo');
  if (nodeTypes.has('cdn')) costItems.push('CDN (CloudFront): ~$5/mo + $0.0085/GB');
  if (nodeTypes.has('client')) costItems.push('Client traffic: $0 (user-side)');

  const total = [18, 30, 15, 15, 5]
    .filter((_, i) => {
      const keys = ['loadBalancer', 'apiServer', 'cache', 'database', 'cdn'];
      return nodeTypes.has(keys[i]);
    })
    .reduce((a, b) => a + b, 0);

  critiques.push({
    section: 'COST_ESTIMATE',
    title: `Estimated cost: ~$${total}/mo (AWS us-east-1)`,
    body: costItems.length > 0 ? costItems.join('\n') : 'Add components to see cost breakdown.',
    severity: 'info',
  });

  return critiques;
}
