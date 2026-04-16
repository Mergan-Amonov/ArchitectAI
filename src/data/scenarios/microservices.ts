import type { Scenario } from './types';

export const microservices: Scenario = {
  id: 'microservices',
  label: 'Microservices Backend',
  description: 'A distributed microservices architecture with inter-service communication',
  targetScale: '50 services, 1M API calls/day',
  keyConstraints: ['service isolation', 'fault tolerance', 'distributed tracing'],
};
