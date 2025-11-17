export interface QueueJob {
  id: string;
  type: string;
  data: unknown;
  priority: number;
  attempts: number;
  maxAttempts: number;
  createdAt: number;
  processAfter?: number;
}

export * from './queue-config.types';
export * from './queue-health.types';