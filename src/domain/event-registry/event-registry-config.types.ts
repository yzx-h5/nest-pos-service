import { Document } from 'mongoose';

export interface EventRegistryConfigModel extends Document {
  key: string;
  articlesPage: number;
  articlesCount: number;
  triggerTime: string;
  maxConcurrency: number;
  processIntervalMs: number;
  enabled: boolean;
  lastTriggeredDate?: string;
  createdTime: Date;
  updateTime: Date;
}

export type EventRegistryConfigUpdateRequest = {
  articlesPage?: number;
  articlesCount?: number;
  triggerTime?: string;
  maxConcurrency?: number;
  processIntervalMs?: number;
  enabled?: boolean;
  lastTriggeredDate?: string;
};
