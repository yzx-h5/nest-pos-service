import { Schema, model } from 'mongoose';
import { EventRegistryConfigModel } from '@/domain/event-registry';

const EVENT_REGISTRY_CONFIG_NAME = 'EventRegistryConfig';

export const EventRegistryConfigSchema = new Schema<EventRegistryConfigModel>(
  {
    key: {
      type: String,
      unique: true,
      required: true,
      default: 'default',
    },
    articlesPage: {
      type: Number,
      default: 1,
    },
    articlesCount: {
      type: Number,
      default: 50,
    },
    triggerTime: {
      type: String,
      default: '00:00',
    },
    maxConcurrency: {
      type: Number,
      default: 5,
    },
    processIntervalMs: {
      type: Number,
      default: 5000,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    lastTriggeredDate: {
      type: String,
    },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: EVENT_REGISTRY_CONFIG_NAME,
  },
);

EventRegistryConfigSchema.index({ key: 1 }, { unique: true });

export default model<EventRegistryConfigModel>(EVENT_REGISTRY_CONFIG_NAME, EventRegistryConfigSchema);
