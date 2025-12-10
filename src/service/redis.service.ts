import Redis, { RedisOptions } from 'ioredis';
import { Logger, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

import { configuration } from '@/configuration';
import { RedisConnectionStats, RedisPoolOptions, RedisCacheItem } from '@/domain/redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly clients: Redis[] = [];
  private readonly availableClients: Redis[] = [];
  private readonly busyClients: Set<Redis> = new Set();
  private memoryCache: Map<string, RedisCacheItem> = new Map();
  private readonly maxMemoryCacheSize = 1000;
  
  private static instance: RedisService | null = null;
  private initialized = false;
  
  private readonly poolOptions: RedisPoolOptions;
  private readonly redisOptions: RedisOptions;
  
  private stats = {
    connectionsCreated: 0,
    connectionsDestroyed: 0,
    commandsProcessed: 0,
    failedCommands: 0,
    totalResponseTime: 0,
    isHealthy: true,
    lastHealthCheck: Date.now(),
  };

  private healthCheckInterval?: NodeJS.Timeout;
  private memoryCleanupInterval?: NodeJS.Timeout;
  private poolMaintenanceInterval?: NodeJS.Timeout;

  constructor() {
    if (RedisService.instance) {
      return RedisService.instance;
    }
    
    RedisService.instance = this;
    
    this.poolOptions = {
      maxPoolSize: configuration.redisMaxPoolSize,
      minPoolSize: configuration.redisMinPoolSize,
      acquireTimeoutMillis: configuration.redisConnectTimeout,
      idleTimeoutMillis: configuration.redisIdleTimeout,
      evictionRunIntervalMillis: 30000,
      numTestsPerEvictionRun: 3,
      softIdleTimeoutMillis: configuration.redisIdleTimeout / 2,
      testOnBorrow: true,
      testOnReturn: false,
      testWhileIdle: true,
    };

    this.redisOptions = {
      host: configuration.redisHost,
      port: configuration.redisPort,
      password: configuration.redisPassword,
      db: configuration.redisDb,
      connectTimeout: configuration.redisConnectTimeout,
      commandTimeout: configuration.redisCommandTimeout,
      lazyConnect: true,
      maxRetriesPerRequest: configuration.redisMaxRetries,
      enableOfflineQueue: true,
      connectionName: configuration.redisConnectionName,
      keepAlive: configuration.redisKeepAlive ? 30000 : 0,
      family: 4,
      enableReadyCheck: true,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        if (times <= 3) {
          this.logger.warn(`Redis重试第${times}次，延迟${delay}ms`);
        }
        return delay;
      },
      reconnectOnError: (err: Error) => {
        this.logger.error('Redis连接错误，尝试重连', err.message);
        return err.message.includes('READONLY') || err.message.includes('ETIMEDOUT');
      },
    };
  }

  async onModuleInit() {
    if (this.initialized) {
      this.logger.log('Redis连接池初始化完成');
      return;
    }
    
    this.logger.log('正在初始化Redis连接池...');
    
    try {
      await this.createMinimumConnections();
      this.setupEventListeners();
      this.startPeriodicTasks();
      
      this.initialized = true;
      this.logger.log(`Redis连接池初始化完成 (${this.clients.length}/${this.poolOptions.maxPoolSize})`);
    } catch (error) {
      this.logger.error('Redis连接池初始化失败', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    if (!this.initialized) {
      return;
    }

    
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    if (this.memoryCleanupInterval) {
      clearInterval(this.memoryCleanupInterval);
    }
    if (this.poolMaintenanceInterval) {
      clearInterval(this.poolMaintenanceInterval);
    }
    
    const closePromises = this.clients.map(client => {
      return client.quit().catch(err => {
        this.logger.warn('关闭Redis连接时出错', err);
      });
    });
    
    await Promise.allSettled(closePromises);
    this.clients.length = 0;
    this.availableClients.length = 0;
    this.busyClients.clear();
    
    this.initialized = false;
    RedisService.instance = null;
    
    this.logger.log('Redis连接池已关闭');
  }

  /**
   * 创建最小连接数的连接
   */
  private async createMinimumConnections(): Promise<void> {
    const createPromises = [];
    for (let i = 0; i < this.poolOptions.minPoolSize; i++) {
      createPromises.push(
        new Promise(async (resolve, reject) => {
          try {
            await new Promise(r => setTimeout(r, Math.random() * 500));
            const client = await this.createConnection();
            resolve(client);
          } catch (error) {
            reject(error);
          }
        })
      );
    }
    await Promise.all(createPromises);
  }

  /**
   * 创建新连接
   */
  private async createConnection(): Promise<Redis> {
    const client = new Redis(this.redisOptions);
    await client.connect();
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Redis连接超时'));
      }, this.redisOptions.connectTimeout);

      if (client.status === 'ready') {
        clearTimeout(timeout);
        resolve();
        return;
      }

      const onReady = () => {
        clearTimeout(timeout);
        client.removeListener('error', onError);
        resolve();
      };

      const onError = (err: Error) => {
        clearTimeout(timeout);
        client.removeListener('ready', onReady);
        reject(err);
      };

      client.on('ready', onReady);
      client.on('error', onError);
    });

    this.clients.push(client);
    this.availableClients.push(client);
    this.stats.connectionsCreated++;
    
    this.setupConnectionEventListeners(client);
    return client;
  }

  /**
   * 为单个连接设置事件监听器
   */
  private setupConnectionEventListeners(client: Redis): void {
    client.on('error', (err) => {
      this.logger.error('Redis连接错误', err);
      this.stats.failedCommands++;
      this.stats.isHealthy = false;
    });

    client.on('close', () => {
      this.logger.warn('Redis连接已关闭');
      this.stats.isHealthy = false;
    });

    client.on('reconnecting', () => {
      this.logger.warn('Redis正在重连...');
    });

    client.on('end', () => {
      this.logger.warn('Redis连接已结束');
      this.removeConnection(client);
    });
  }

  private setupEventListeners(): void {
  }

  private startPeriodicTasks(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000);

    this.memoryCleanupInterval = setInterval(() => {
      this.cleanupExpiredMemoryCache();
    }, 60000);

    this.poolMaintenanceInterval = setInterval(() => {
      this.maintainConnectionPool();
    }, 30000);
  }

  /**
   * 获取连接
   */
  private async acquireConnection(): Promise<Redis> {
    const startTime = Date.now();
    
    try {
      if (this.availableClients.length > 0) {
        const client = this.availableClients.shift()!;
        
        if (client.status !== 'ready') {
          try {
            await client.connect();
            await new Promise<void>((resolve, reject) => {
              const timeout = setTimeout(() => {
                reject(new Error('Redis连接就绪超时'));
              }, 5000);

              if (client.status === 'ready') {
                clearTimeout(timeout);
                resolve();
                return;
              }

              const onReady = () => {
                clearTimeout(timeout);
                client.removeListener('error', onError);
                resolve();
              };

              const onError = (err: Error) => {
                clearTimeout(timeout);
                client.removeListener('ready', onReady);
                reject(err);
              };

              client.on('ready', onReady);
              client.on('error', onError);
            });
          } catch (error) {
            this.removeConnection(client);
            return await this.acquireConnection();
          }
        }
        
        this.busyClients.add(client);
        return client;
      }

      if (this.clients.length < this.poolOptions.maxPoolSize) {
        const client = await this.createConnection();
        this.busyClients.add(client);
        const index = this.availableClients.indexOf(client);
        if (index > -1) {
          this.availableClients.splice(index, 1);
        }
        return client;
      }

      return await this.waitForAvailableConnection();
    } catch (error) {
      this.logger.error('获取Redis连接失败', error);
      throw error;
    } finally {
      const duration = Date.now() - startTime;
      this.stats.totalResponseTime += duration;
    }
  }

  /**
   * 等待可用连接
   */
  private async waitForAvailableConnection(): Promise<Redis> {
    const startTime = Date.now();
    const timeout = this.poolOptions.acquireTimeoutMillis;

    return new Promise((resolve, reject) => {
      const checkInterval = setInterval(() => {
        if (this.availableClients.length > 0) {
          clearInterval(checkInterval);
          const client = this.availableClients.shift()!;
          this.busyClients.add(client);
          resolve(client);
          return;
        }

        if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval);
          reject(new Error('获取Redis连接超时'));
        }
      }, 10);
    });
  }

  /**
   * 释放连接
   */
  private releaseConnection(client: Redis): void {
    if (this.busyClients.has(client)) {
      this.busyClients.delete(client);
      this.availableClients.push(client);
    }
  }

  /**
   * 移除连接
   */
  private removeConnection(client: Redis): void {
    const clientIndex = this.clients.indexOf(client);
    if (clientIndex > -1) {
      this.clients.splice(clientIndex, 1);
    }

    const availableIndex = this.availableClients.indexOf(client);
    if (availableIndex > -1) {
      this.availableClients.splice(availableIndex, 1);
    }

    this.busyClients.delete(client);
    this.stats.connectionsDestroyed++;
  }

  /**
   * 执行Redis命令（带重试机制）
   */
  private async executeCommand<T>(
    operation: (client: Redis) => Promise<T>,
    operationName: string = 'unknown'
  ): Promise<T> {
    let client: Redis | null = null;
    const startTime = Date.now();
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.redisOptions.maxRetriesPerRequest + 1; attempt++) {
      try {
        client = await this.acquireConnection();
        
        const extendedTimeout = this.shouldExtendTimeout(operationName);
        if (extendedTimeout) {
          const result = await Promise.race([
            operation(client),
            new Promise<T>((_, reject) => {
              setTimeout(() => {
                reject(new Error(`Redis命令超时: ${operationName} (${extendedTimeout}ms)`));
              }, extendedTimeout);
            })
          ]);
          this.stats.commandsProcessed++;
          return result;
        } else {
          const result = await operation(client);
          this.stats.commandsProcessed++;
          return result;
        }
      } catch (error) {
        lastError = error as Error;
        this.stats.failedCommands++;
        
        if (attempt > this.redisOptions.maxRetriesPerRequest || !this.shouldRetry(error as Error)) {
          if (attempt > this.redisOptions.maxRetriesPerRequest) {
            this.logger.error(`Redis命令执行失败: ${operationName} (尝试 ${attempt}/${this.redisOptions.maxRetriesPerRequest + 1})`, error);
          }
          throw error;
        }

        if (client && this.isConnectionError(error as Error)) {
          this.removeConnection(client);
          client = null;
        }

        const delay = Math.min(attempt * 1000, 3000);
        if (attempt <= 3) {
          this.logger.warn(`Redis命令重试: ${operationName} (尝试 ${attempt}/${this.redisOptions.maxRetriesPerRequest + 1})，${delay}ms后重试`);
        }
        await new Promise(resolve => setTimeout(resolve, delay));
      } finally {
        if (client) {
          this.releaseConnection(client);
          client = null;
        }
      }
    }

    const duration = Date.now() - startTime;
    this.stats.totalResponseTime += duration;
    throw lastError || new Error(`Redis命令执行失败: ${operationName}`);
  }

  /**
   * 判断是否应该为特定操作扩展超时时间
   */
  private shouldExtendTimeout(operationName: string): number | null {
    const criticalOperations = ['set', 'get', 'setKeyWithExpiration', 'hset', 'hget'];
    if (criticalOperations.includes(operationName)) {
      return 15000;
    }
    
    const complexOperations = ['getMemoryInfo', 'getKeysByPattern'];
    if (complexOperations.includes(operationName)) {
      return 30000;
    }
    
    return null;
  }

  /**
   * 判断是否应该重试
   */
  private shouldRetry(error: Error): boolean {
    const retryableErrors = [
      'ETIMEDOUT',
      'ECONNRESET',
      'ENOTFOUND',
      'ECONNREFUSED',
      'Command timed out',
      'Connection is closed',
      'Stream isn\'t writeable'
    ];
    
    return retryableErrors.some(msg => error.message.includes(msg));
  }

  /**
   * 判断是否为连接错误
   */
  private isConnectionError(error: Error): boolean {
    const connectionErrors = [
      'Connection is closed',
      'Stream isn\'t writeable',
      'ECONNRESET',
      'ENOTFOUND',
      'ECONNREFUSED'
    ];
    
    return connectionErrors.some(msg => error.message.includes(msg));
  }

  /**
   * 健康检查
   */
  private async performHealthCheck(): Promise<void> {
    try {
      await this.executeCommand(async (client) => {
        await client.ping();
      }, 'healthCheck');
      
      this.stats.isHealthy = true;
      this.stats.lastHealthCheck = Date.now();
    } catch (error) {
      this.stats.isHealthy = false;
      this.logger.warn('Redis健康检查失败', error);
    }
  }

  /**
   * 连接池维护
   */
  private async maintainConnectionPool(): Promise<void> {
    try {
      for (const client of this.availableClients) {
        if (this.clients.length > this.poolOptions.minPoolSize) {
          if (this.availableClients.length > this.poolOptions.minPoolSize) {
            const index = this.availableClients.indexOf(client);
            if (index > -1) {
              this.availableClients.splice(index, 1);
              this.removeConnection(client);
              await client.quit();
            }
          }
        }
      }
      let createdCount = 0;
      while (this.clients.length < this.poolOptions.minPoolSize) {
        try {
          await this.createConnection();
          createdCount++;
        } catch (error) {
          this.logger.warn('创建最小连接失败', error);
          break;
        }
      }

      if (createdCount > 0) {
        this.logger.debug(`创建 ${createdCount} 个连接以满足最小连接数`);
      }
    } catch (error) {
      this.logger.error('连接池维护失败', error);
    }
  }

  /**
   * 获取Redis连接状态
   */
  getConnectionStatus(): string {
    if (this.clients.length === 0) {
      return 'disconnected';
    }

    const firstClient = this.clients[0];
    if (!firstClient) {
      return 'disconnected';
    }
    
    const status = firstClient.status;
    switch (status) {
      case 'ready':
        return 'connected';
      case 'connecting':
        return 'connecting';
      case 'reconnecting':
        return 'reconnecting';
      case 'close':
      case 'end':
        return 'disconnected';
      default:
        return status || 'unknown';
    }
  }

  /**
   * 获取连接池统计信息
   */
  getConnectionStats(): RedisConnectionStats {
    const avgResponseTime = this.stats.commandsProcessed > 0 
      ? this.stats.totalResponseTime / this.stats.commandsProcessed 
      : 0;

    return {
      status: this.getConnectionStatus(),
      usedConnections: this.busyClients.size,
      totalConnections: this.clients.length,
      idleConnections: this.availableClients.length,
      maxConnections: this.poolOptions.maxPoolSize,
      minConnections: this.poolOptions.minPoolSize,
      connectionsCreated: this.stats.connectionsCreated,
      connectionsDestroyed: this.stats.connectionsDestroyed,
      commandsProcessed: this.stats.commandsProcessed,
      failedCommands: this.stats.failedCommands,
      averageResponseTime: Math.round(avgResponseTime),
    };
  }

  /**
   * 获取内存缓存统计信息
   */
  getMemoryCacheStats() {
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;

    for (const [key, data] of this.memoryCache.entries()) {
      if (data.expiry > now) {
        validEntries++;
      } else {
        expiredEntries++;
      }
    }

    return {
      size: validEntries,
      expiredEntries,
      maxSize: this.maxMemoryCacheSize,
      usagePercent: (validEntries / this.maxMemoryCacheSize) * 100,
    };
  }

  /**
   * 获取Redis内存信息
   */
  async getMemoryInfo() {
    try {
      return await this.executeCommand(async (client) => {
        const info = await client.info('memory');
        const lines = info.split('\r\n');
        const memoryInfo: Record<string, string> = {};

        lines.forEach(line => {
          if (line.includes(':')) {
            const [key, value] = line.split(':');
            memoryInfo[key] = value;
          }
        });

        return {
          usedMemory: memoryInfo.used_memory_human || 'N/A',
          usedMemoryPeak: memoryInfo.used_memory_peak_human || 'N/A',
          usedMemoryRss: memoryInfo.used_memory_rss_human || 'N/A',
          totalSystemMemory: memoryInfo.total_system_memory_human || 'N/A',
          memoryFragmentationRatio: memoryInfo.mem_fragmentation_ratio || 'N/A',
          connectedClients: await this.getConnectedClients(),
        };
      }, 'getMemoryInfo');
    } catch (error) {
      this.logger.error('获取Redis内存信息失败', error);
      return {
        usedMemory: 'Error',
        usedMemoryPeak: 'Error',
        usedMemoryRss: 'Error',
        totalSystemMemory: 'Error',
        memoryFragmentationRatio: 'Error',
        connectedClients: 'Error',
      };
    }
  }

  /**
   * 获取连接的客户端数量
   */
  private async getConnectedClients(): Promise<string> {
    try {
      return await this.executeCommand(async (client) => {
        const info = await client.info('clients');
        const lines = info.split('\r\n');
        for (const line of lines) {
          if (line.startsWith('connected_clients:')) {
            return line.split(':')[1];
          }
        }
        return '0';
      }, 'getConnectedClients');
    } catch (error) {
      return 'Error';
    }
  }

  /**
   * 清除内存缓存
   */
  clearMemoryCache(): void {
    this.memoryCache.clear();
  }

  /**
   * 根据模式获取键
   */
  async getKeysByPattern(pattern: string): Promise<string[]> {
    try {
      return await this.executeCommand(async (client) => {
        return await client.keys(pattern);
      }, 'getKeysByPattern');
    } catch (error) {
      this.logger.error(`获取键失败，模式: ${pattern}`, error);
      return [];
    }
  }

  /**
   * 清理过期的内存缓存条目
   */
  private cleanupExpiredMemoryCache(): void {
    const now = Date.now();

    for (const [key, data] of this.memoryCache.entries()) {
      if (data.expiry <= now) {
        this.memoryCache.delete(key);
      }
    }
  }

  /**
   * 设置内存缓存
   */
  setMemoryCache<T = unknown>(key: string, value: T, ttlSeconds: number = 300): void {
    if (this.memoryCache.size >= this.maxMemoryCacheSize) {
      const firstKey = this.memoryCache.keys().next().value;
      if (firstKey) {
        this.memoryCache.delete(firstKey);
      }
    }

    const expiry = Date.now() + (ttlSeconds * 1000);
    this.memoryCache.set(key, { value, expiry });
  }

  /**
   * 获取内存缓存
   */
  getMemoryCache<T = unknown>(key: string): T | null {
    const data = this.memoryCache.get(key);
    if (!data) {
      return null;
    }

    if (data.expiry <= Date.now()) {
      this.memoryCache.delete(key);
      return null;
    }

    return data.value as T;
  }

  /**
   * 设置键值对并指定过期时间
   */
  async setKeyWithExpiration(key: string, value: string, expiresIn: number): Promise<void> {
    await this.executeCommand(async (client) => {
      await client.set(key, value, 'EX', expiresIn);
    }, 'setKeyWithExpiration');
  }

  /**
   * 设置键值对
   */
  async set(key: string, value: string, ttlSeconds?: number) {
    return await this.executeCommand(async (client) => {
      if (ttlSeconds) {
        return await client.set(key, value, 'EX', ttlSeconds);
      } else {
        return await client.set(key, value);
      }
    }, 'set');
  }

  /**
   * 检查键是否存在
   */
  async exists(key: string): Promise<boolean> {
    const result = await this.executeCommand(async (client) => {
      return await client.exists(key);
    }, 'exists');
    return result === 1;
  }

  /**
   * 获取键的值
   */
  async get(key: string): Promise<string | null> {
    return await this.executeCommand(async (client) => {
      return await client.get(key);
    }, 'get');
  }

  /**
   * 删除键
   */
  async del(key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.del(key);
    }, 'del');
  }

  /**
   * 哈希表设置字段
   */
  async hset(hash: string, key: string, value: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.hset(hash, key, value);
    }, 'hset');
  }

  /**
   * 哈希表删除字段
   */
  async hdel(hash: string, key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.hdel(hash, key);
    }, 'hdel');
  }

  /**
   * 获取哈希表字段值
   */
  async hget(hash: string, key: string): Promise<string | null> {
    return await this.executeCommand(async (client) => {
      return await client.hget(hash, key);
    }, 'hget');
  }

  /**
   * 获取哈希表所有字段
   */
  async hgetall(hash: string): Promise<Record<string, string>> {
    return await this.executeCommand(async (client) => {
      return await client.hgetall(hash);
    }, 'hgetall');
  }

  /**
   * 列表左侧推入
   */
  async lpush(key: string, ...values: string[]): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.lpush(key, ...values);
    }, 'lpush');
  }

  /**
   * 列表右侧弹出
   */
  async rpop(key: string): Promise<string | null> {
    return await this.executeCommand(async (client) => {
      return await client.rpop(key);
    }, 'rpop');
  }

  /**
   * 列表右侧推入
   */
  async rpush(key: string, ...values: string[]): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.rpush(key, ...values);
    }, 'rpush');
  }

  /**
   * 列表左侧弹出
   */
  async lpop(key: string): Promise<string | null> {
    return await this.executeCommand(async (client) => {
      return await client.lpop(key);
    }, 'lpop');
  }

  /**
   * 获取列表长度
   */
  async llen(key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.llen(key);
    }, 'llen');
  }

  /**
   * 设置键的过期时间
   */
  async expire(key: string, seconds: number): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.expire(key, seconds);
    }, 'expire');
  }

  /**
   * 获取键的剩余过期时间
   */
  async ttl(key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.ttl(key);
    }, 'ttl');
  }

  /**
   * 原子性增加数值
   */
  async incr(key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.incr(key);
    }, 'incr');
  }

  /**
   * 原子性减少数值
   */
  async decr(key: string): Promise<number> {
    return await this.executeCommand(async (client) => {
      return await client.decr(key);
    }, 'decr');
  }
}
