import type { Scenario } from './types';
import { urlShortener } from './url-shortener';
import { eCommerce } from './e-commerce';
import { microservices } from './microservices';
import { realtimeChat } from './realtime-chat';

export const SCENARIOS: Record<string, Scenario> = {
  [urlShortener.id]: urlShortener,
  [eCommerce.id]: eCommerce,
  [microservices.id]: microservices,
  [realtimeChat.id]: realtimeChat,
};

export type { Scenario };
