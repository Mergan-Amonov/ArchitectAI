import type { Scenario } from './types';

export const eCommerce: Scenario = {
  id: 'e-commerce',
  label: 'E-Commerce Platform',
  description: 'An online retail platform with product catalog, cart, and checkout',
  targetScale: '100k daily active users, 10k orders/day',
  keyConstraints: ['payment reliability', 'inventory consistency', 'search latency <200ms'],
};
