import Redis, { RedisOptions } from 'ioredis';
import { Logger, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

import { configuration } from '@/configuration';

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

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly clients: Redis[] = [];
  private readonly availableClients: Redis[] = [];
  private readonly busyClients: Set<Redis> = new Set();
  private memoryCache: Map<string, { value: any; expiry: number }> = new Map();
  private readonly maxMemoryCacheSize = 1000;
  
  // 单例检查
  private static instance: RedisService | null = null;
  private initialized = false;
  
  // 连接池配置
  private readonly poolOptions: RedisPoolOptions;
  private readonly redisOptions: RedisOptions;
  
  // 统计信息
  private stats = {
    connectionsCreated: 0,
    connectionsDestroyed: 0,
    commandsProcessed: 0,
    failedCommands: 0,
    totalResponseTime: 0,
    isHealthy: true,
    lastHealthCheck: Date.now(),
  };

  // 健康检查和维护
  private healthCheckInterval?: NodeJS.Timeout;
  private memoryCleanupInterval?: NodeJS.Timeout;
  private poolMaintenanceInterval?: NodeJS.Timeout;

  constructor() {
    // 检查是否已经有实例
    if (RedisService.instance) {
      this.logger.warn('RedisService已经存在实例，跳过重复初始化');
      return RedisService.instance;
    }
    
    RedisService.instance = this;
    
    // 配置连接池选项
    this.poolOptions = {
      maxPoolSize: configuration.redisMaxPoolSize,
      minPoolSize: configuration.redisMinPoolSize,
      acquireTimeoutMillis: configuration.redisConnectTimeout,
      idleTimeoutMillis: configuration.redisIdleTimeout,
      evictionRunIntervalMillis: 30000, // 30秒
      numTestsPerEvictionRun: 3,
      softIdleTimeoutMillis: configuration.redisIdleTimeout / 2,
      testOnBorrow: true,
      testOnReturn: false,
      testWhileIdle: true,
    };

    // 配置Redis选项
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
      // 连接池相关配置
      enableReadyCheck: true,
      // 重试策略
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        if (times <= 3) { // 只在前3次重试时记录日志
          this.logger.warn(`Redis重试第${times}次，延迟${delay}ms`);
        }
        return delay;
      },
      // 重连策略
      reconnectOnError: (err: Error) => {
        this.logger.error('Redis连接错误，尝试重连', err.message);
        return err.message.includes('READONLY') || err.message.includes('ETIMEDOUT');
      },
    };
  }

  async onModuleInit() {
    // 防止重复初始化
    if (this.initialized) {
      this.logger.log('Redis连接池初始化完成');
      return;
    }
    
    this.logger.log('正在初始化Redis连接池...');
    
    try {
      // 创建最小连接数的连接
      await this.createMinimumConnections();
      
      // 设置事件监听器
      this.setupEventListeners();
      
      // 启动定期任务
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
    
    this.logger.log('正在关闭Redis连接池...');
    
    // 清理定期任务
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    if (this.memoryCleanupInterval) {
      clearInterval(this.memoryCleanupInterval);
    }
    if (this.poolMaintenanceInterval) {
      clearInterval(this.poolMaintenanceInterval);
    }
    
    // 关闭所有连接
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
      // 添加延迟避免并发问题
      createPromises.push(
        new Promise(async (resolve, reject) => {
          try {
            // 添加随机延迟 0-500ms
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
    
    // 由于使用了lazyConnect，需要显式连接
    await client.connect();
    
    // 等待连接就绪
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Redis连接超时'));
      }, this.redisOptions.connectTimeout);

      // 如果连接已经就绪，直接resolve
      if (client.status === 'ready') {
        clearTimeout(timeout);
        resolve();
        return;
      }

      // 连接就绪事件
      const onReady = () => {
        clearTimeout(timeout);
        client.removeListener('error', onError);
        resolve();
      };

      // 连接错误事件
      const onError = (err: Error) => {
        clearTimeout(timeout);
        client.removeListener('ready', onReady);
        reject(err);
      };

      // 监听就绪和错误事件
      client.on('ready', onReady);
      client.on('error', onError);
    });

    this.clients.push(client);
    this.availableClients.push(client);
    this.stats.connectionsCreated++;
    
    // 设置连接事件监听器
    this.setupConnectionEventListeners(client);
    
    // 只在连接数少于等于最小连接数时记录日志
    if (this.clients.length <= this.poolOptions.minPoolSize) {
      this.logger.debug(`创建Redis连接 (${this.clients.length}/${this.poolOptions.maxPoolSize})`);
    }
    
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
    
    // 移除connect和ready事件的日志，减少噪音
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 事件监听器已在创建连接时设置
  }

  /**
   * 启动定期任务
   */
  private startPeriodicTasks(): void {
    // 健康检查
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000); // 每30秒检查一次

    // 内存缓存清理
    this.memoryCleanupInterval = setInterval(() => {
      this.cleanupExpiredMemoryCache();
    }, 60000); // 每分钟清理一次

    // 连接池维护
    this.poolMaintenanceInterval = setInterval(() => {
      this.maintainConnectionPool();
    }, 30000); // 每30秒维护一次
  }

  /**
   * 获取连接
   */
  private async acquireConnection(): Promise<Redis> {
    const startTime = Date.now();
    
    try {
      // 检查是否有可用连接
      if (this.availableClients.length > 0) {
        const client = this.availableClients.shift()!;
        
        // 确保连接是就绪状态
        if (client.status !== 'ready') {
          // 如果连接不是就绪状态，尝试重新连接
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
            // 连接失败，移除这个连接并重新获取
            this.removeConnection(client);
            return await this.acquireConnection();
          }
        }
        
        this.busyClients.add(client);
        return client;
      }

      // 如果没有可用连接且未达到最大连接数，创建新连接
      if (this.clients.length < this.poolOptions.maxPoolSize) {
        const client = await this.createConnection();
        this.busyClients.add(client);
        // 从可用连接列表中移除（因为刚创建时会加入）
        const index = this.availableClients.indexOf(client);
        if (index > -1) {
          this.availableClients.splice(index, 1);
        }
        return client;
      }

      // 等待连接可用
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

    // 实现重试机制
    for (let attempt = 1; attempt <= this.redisOptions.maxRetriesPerRequest + 1; attempt++) {
      try {
        client = await this.acquireConnection();
        
        // 对于重要的操作，增加超时时间
        const extendedTimeout = this.shouldExtendTimeout(operationName);
        if (extendedTimeout) {
          // 为关键操作增加超时时间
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
        
        // 如果是最后一次尝试，或者是不可重试的错误，直接抛出
        if (attempt > this.redisOptions.maxRetriesPerRequest || !this.shouldRetry(error as Error)) {
          // 只在最后一次尝试失败时记录错误日志
          if (attempt > this.redisOptions.maxRetriesPerRequest) {
            this.logger.error(`Redis命令执行失败: ${operationName} (尝试 ${attempt}/${this.redisOptions.maxRetriesPerRequest + 1})`, error);
          }
          throw error;
        }

        // 如果连接有问题，移除并获取新连接
        if (client && this.isConnectionError(error as Error)) {
          this.removeConnection(client);
          client = null;
        }

        // 等待一段时间后重试
        const delay = Math.min(attempt * 1000, 3000); // 最多等待3秒
        // 只在前3次重试时记录警告日志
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

    // 如果所有重试都失败了，抛出最后的错误
    const duration = Date.now() - startTime;
    this.stats.totalResponseTime += duration;
    throw lastError || new Error(`Redis命令执行失败: ${operationName}`);
  }

  /**
   * 判断是否应该为特定操作扩展超时时间
   */
  private shouldExtendTimeout(operationName: string): number | null {
    // 为关键操作增加超时时间
    const criticalOperations = ['set', 'get', 'setKeyWithExpiration', 'hset', 'hget'];
    if (criticalOperations.includes(operationName)) {
      return 15000; // 15秒超时
    }
    
    // 为复杂操作增加更长的超时时间
    const complexOperations = ['getMemoryInfo', 'getKeysByPattern'];
    if (complexOperations.includes(operationName)) {
      return 30000; // 30秒超时
    }
    
    return null; // 使用默认超时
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
      // 移除健康检查成功的日志，减少噪音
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
      // 移除空闲超时的连接
      const now = Date.now();
      const idleTimeout = this.poolOptions.idleTimeoutMillis;
      let removedCount = 0;
      
      for (const client of this.availableClients) {
        // 检查连接是否空闲太久
        if (this.clients.length > this.poolOptions.minPoolSize) {
          // 简单的空闲检查，实际应该记录每个连接的最后使用时间
          if (this.availableClients.length > this.poolOptions.minPoolSize) {
            const index = this.availableClients.indexOf(client);
            if (index > -1) {
              this.availableClients.splice(index, 1);
              this.removeConnection(client);
              await client.quit();
              removedCount++;
            }
          }
        }
      }

      // 只在移除连接时记录日志
      if (removedCount > 0) {
        this.logger.debug(`移除 ${removedCount} 个空闲连接`);
      }

      // 确保最小连接数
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

      // 只在创建连接时记录日志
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
    const beforeSize = this.memoryCache.size;
    this.memoryCache.clear();
    if (beforeSize > 0) {
      this.logger.log(`内存缓存已清理，清理前条目数: ${beforeSize}`);
    }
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
    let cleanedCount = 0;

    for (const [key, data] of this.memoryCache.entries()) {
      if (data.expiry <= now) {
        this.memoryCache.delete(key);
        cleanedCount++;
      }
    }

    // 只在清理了较多条目时记录日志
    if (cleanedCount > 10) {
      this.logger.debug(`清理了 ${cleanedCount} 个过期的内存缓存条目`);
    }
  }

  /**
   * 设置内存缓存
   */
  setMemoryCache(key: string, value: any, ttlSeconds: number = 300): void {
    // 如果缓存已满，清理最旧的条目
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
  getMemoryCache(key: string): any {
    const data = this.memoryCache.get(key);
    if (!data) {
      return null;
    }

    if (data.expiry <= Date.now()) {
      this.memoryCache.delete(key);
      return null;
    }

    return data.value;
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
   * 列表右侧推入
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
