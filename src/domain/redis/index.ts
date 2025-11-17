// Redis 连接统计信息接口
export interface RedisConnectionStats {
  status: string;
  usedConnections: number;
  totalConnections: number;
  idleConnections: number;
  maxConnections: number;
  minConnections: number;
  connectionsCreated: number;
  connectionsDestroyed: number;
  commandsProcessed: number;
  failedCommands: number;
  averageResponseTime: number;
}

// Redis 连接池配置选项接口
export interface RedisPoolOptions {
  maxPoolSize: number;
  minPoolSize: number;
  acquireTimeoutMillis: number;
  idleTimeoutMillis: number;
  evictionRunIntervalMillis: number;
  numTestsPerEvictionRun: number;
  softIdleTimeoutMillis: number;
  testOnBorrow: boolean;
  testOnReturn: boolean;
  testWhileIdle: boolean;
}

// Redis 连接状态枚举
export enum RedisConnectionStatus {
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  ERROR = 'error'
}

// Redis 命令类型枚举
export enum RedisCommandType {
  GET = 'get',
  SET = 'set',
  DEL = 'del',
  HGET = 'hget',
  HSET = 'hset',
  HDEL = 'hdel',
  LPUSH = 'lpush',
  RPOP = 'rpop',
  LLEN = 'llen',
  EXPIRE = 'expire',
  TTL = 'ttl'
}

// Redis 缓存项接口
export interface RedisCacheItem {
  value: unknown;
  expiry: number;
}

// Redis 健康检查结果接口
export interface RedisHealthInfo {
  status: string;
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

// Redis 内存缓存统计信息接口
export interface MemoryCacheStats {
  size: number;
  expiredEntries: number;
  maxSize: number;
  usagePercent: number;
}