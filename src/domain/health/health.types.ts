import { MemoryCacheStats, RedisConnectionStats } from '@/domain/redis';

/**
 * Redis服务状态接口
 */
export interface RedisServiceStatus {
  status: string;
  memoryCache: MemoryCacheStats;
  connectionPool: {
    status: string;
    totalConnections: number;
    usedConnections: number;
    idleConnections: number;
    healthScore: number;
  };
}

/**
 * Redis详细信息接口
 */
export interface RedisDetailedInfo {
  status: string;
  memoryInfo: RedisMemoryInfo;
  memoryCache: MemoryCacheStats;
  connectionPool: RedisConnectionStats;
}

/**
 * Redis内存信息接口
 */
export interface RedisMemoryInfo {
  usedMemory: string;
  usedMemoryPeak: string;
  usedMemoryRss: string;
  totalSystemMemory: string;
  memoryFragmentationRatio: string;
  connectedClients: string;
}

/**
 * Apollo服务状态接口
 */
export interface ApolloServiceStatus {
  status: string;
  circuitBreakerOpen: boolean;
  usingCache: boolean;
  failureCount: number;
}

/**
 * Apollo详细状态接口
 */
export interface ApolloDetailedStatus {
  available: boolean;
  circuitBreakerOpen: boolean;
  failureCount: number;
  lastFetchTime: number;
  usingCache: boolean;
  config?: Record<string, unknown>;
}

/**
 * 数据库服务状态接口
 */
export interface DatabaseServiceStatus {
  status: string;
}

/**
 * 服务状态接口
 */
export interface ServicesStatus {
  redis: RedisServiceStatus | RedisDetailedInfo;
  apollo: ApolloServiceStatus | ApolloDetailedStatus;
  database: DatabaseServiceStatus;
}

/**
 * 系统信息接口（基础）
 */
export interface SystemInfo {
  uptime: number;
  memory: NodeJS.MemoryUsage;
  nodeVersion: string;
  platform: string;
}

/**
 * 系统信息接口（详细）
 */
export interface DetailedSystemInfo {
  uptime: number;
  memory: {
    rss: string;
    heapTotal: string;
    heapUsed: string;
    external: string;
  };
  cpu: NodeJS.CpuUsage;
  nodeVersion: string;
  platform: string;
  arch: string;
}

/**
 * 性能指标接口
 */
export interface PerformanceMetrics {
  eventLoopDelay: [number, number];
  processId: number;
  memoryUsagePercent: number;
}

/**
 * 系统指标接口
 */
export interface SystemMetrics {
  uptime: number;
  memory: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
    heapUsedPercent: number;
  };
  cpu: {
    user: number;
    system: number;
  };
}

/**
 * Redis连接池指标接口
 */
export interface RedisConnectionPoolMetrics {
  totalConnections: number;
  usedConnections: number;
  idleConnections: number;
  maxConnections: number;
  minConnections: number;
  poolUtilization: number;
  commandsProcessed: number;
  failedCommands: number;
  averageResponseTime: number;
  successRate: number;
}

/**
 * 缓存指标接口
 */
export interface CacheMetrics {
  redis: {
    status: string;
    connectionPool: RedisConnectionPoolMetrics;
  };
  memory: {
    size: number;
    maxSize: number;
    usage: number;
  };
}

/**
 * 应用指标接口
 */
export interface ApplicationMetrics {
  nodeVersion: string;
  platform: string;
  arch: string;
  pid: number;
}

/**
 * 完整指标接口
 */
export interface FullMetrics {
  system: SystemMetrics;
  cache: CacheMetrics;
  application: ApplicationMetrics;
}

/**
 * Redis连接池详细信息接口
 */
export interface RedisPoolDetails {
  connectionPool: RedisConnectionStats & {
    poolUtilization: number;
    connectionEfficiency: number;
    successRate: number;
  };
  memoryInfo: RedisMemoryInfo;
  memoryCache: MemoryCacheStats;
  recommendations: string[];
}

/**
 * 健康检查结果接口
 */
export interface HealthCheckResult {
  status: string;
  timestamp: string;
  responseTime: string;
  services?: ServicesStatus;
  system?: SystemInfo;
  error?: string;
}

/**
 * 详细健康检查结果接口
 */
export interface DetailedHealthCheckResult {
  status: string;
  timestamp: string;
  responseTime: string;
  services?: {
    redis: RedisDetailedInfo;
    apollo: ApolloDetailedStatus;
    database: DatabaseServiceStatus;
  };
  system?: DetailedSystemInfo;
  performance?: PerformanceMetrics;
  error?: string;
}

/**
 * 性能指标结果接口
 */
export interface MetricsResult {
  timestamp: string;
  metrics: FullMetrics;
}

/**
 * Redis连接池状态结果接口
 */
export interface RedisPoolStatusResult {
  status: string;
  timestamp: string;
  redis?: RedisPoolDetails;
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

