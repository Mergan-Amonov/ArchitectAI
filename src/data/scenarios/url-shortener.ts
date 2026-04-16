import type { Scenario } from './types';

export const urlShortener: Scenario = {
  id: 'url-shortener',
  label: 'URL Shortener',
  description: 'A URL shortening service handling millions of daily redirects',
  targetScale: '10M req/day (~115 req/s avg, 500 req/s peak)',
  keyConstraints: ['sub-100ms redirect latency', 'no URL collisions', 'traffic spike handling'],
};
