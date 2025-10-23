/**
 * 健康检查结果接口
 */
export interface HealthCheckResult {
  status: string;
  timestamp: string;
  responseTime: string;
  services?: any;
  system?: any;
  error?: string;
}

/**
 * 详细健康检查结果接口
 */
export interface DetailedHealthCheckResult extends HealthCheckResult {
  performance?: any;
}

/**
 * 性能指标结果接口
 */
export interface MetricsResult {
  timestamp: string;
  metrics: any;
}

/**
 * Redis连接池状态结果接口
 */
export interface RedisPoolStatusResult {
  status: string;
  timestamp: string;
  redis?: any;
  message?: string;
  error?: string;
}

/**
 * 缓存清理结果接口
 */
export interface CacheClearResult {
  status: string;
  message: string;
  timestamp: string;
  error?: string;
}

