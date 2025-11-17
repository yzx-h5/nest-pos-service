import { QueueStats } from './queue-config.types';

/**
 * 性能指标项
 */
export interface PerformanceMetric {
  avg: number;
  min: number;
  max: number;
  count: number;
}

/**
 * 性能指标集合
 */
export type PerformanceMetrics = Record<string, PerformanceMetric>;

/**
 * 队列健康检查状态
 */
export interface QueueHealthCheck {
  status: 'ok' | 'warning';
  warnings: string[];
  stats?: QueueStats;
  metrics?: PerformanceMetrics;
}

/**
 * 整体健康状态
 */
export interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  checks: {
    productQueue: QueueHealthCheck;
    fileQueue: QueueHealthCheck;
    performance: QueueHealthCheck;
  };
  timestamp: string;
}

