/**
 * 队列健康检查状态
 */
export interface QueueHealthCheck {
  status: 'ok' | 'warning';
  warnings: string[];
  stats?: any;
  metrics?: any;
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

