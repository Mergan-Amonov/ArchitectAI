import type { Scenario } from './types';

export const realtimeChat: Scenario = {
  id: 'realtime-chat',
  label: 'Realtime Chat App',
  description: 'A messaging platform with presence, history, and real-time delivery',
  targetScale: '500k concurrent users, 100M messages/day',
  keyConstraints: ['<100ms message delivery', 'message ordering', 'presence accuracy'],
};
