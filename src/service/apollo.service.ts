import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { configuration } from '@/configuration';
import { RedisService } from '@/service/redis.service';

@Injectable()
export class ApolloConfigService implements OnModuleInit {
  private readonly logger = new Logger(ApolloConfigService.name);
  private readonly http: AxiosInstance;
  private config: any = configuration; // 默认使用本地配置
  private lastFetchTime: number = 0;
  private isFetching: boolean = false;
  private readonly cacheKey = 'apollo_config';
  private readonly circuitBreakerKey = 'apollo_circuit_breaker';
  private readonly cacheTimeout: number;
  private readonly circuitBreakerTimeout: number;
  private readonly maxRetries: number;
  private readonly warningInterval: number;
  private readonly failureThreshold: number;
  private lastWarningTime: number = 0; // 上次警告时间
  private circuitBreakerState: {
    isOpen: boolean;
    lastFailureTime: number;
    failureCount: number;
  } = {
    isOpen: false,
    lastFailureTime: 0,
    failureCount: 0,
  };

  // 错误日志控制
  private readonly errorLogInterval = 300000; // 5分钟内相同错误只记录一次
  private lastLoggedErrors = new Map<string, number>();
  private isConfigServiceAvailable = true; // 配置服务可用性状态

  constructor(
    private readonly redisService: RedisService,
  ) {
    // 从配置文件获取参数
    this.cacheTimeout = configuration.apolloCacheTimeout || 60000;
    this.circuitBreakerTimeout = configuration.apolloCircuitBreakerTimeout || 300000;
    this.maxRetries = configuration.apolloMaxRetries || 2;
    this.warningInterval = configuration.apolloWarningInterval || 30000;
    this.failureThreshold = configuration.apolloFailureThreshold || 2;
    
    this.http = axios.create({
      timeout: configuration.apolloTimeout || 5000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 启动错误日志清理定时器
    setInterval(() => {
      this.cleanupErrorLogs();
    }, 300000); // 每5分钟清理错误日志计数
  }

  async onModuleInit() {
    // 异步初始化，不阻塞应用启动
    this.initializeConfigAsync().catch(error => {
      this.logControlledError('Apollo初始化', `Apollo config initialization failed, using defaults: ${error.message}`);
    });
  }

  /**
   * 控制错误日志输出，避免重复日志
   */
  private logControlledError(type: string, message: string, level: 'error' | 'warn' = 'error') {
    const now = Date.now();
    const errorKey = `${type}:${message}`;
    const lastLogTime = this.lastLoggedErrors.get(errorKey) || 0;
    
    // 如果同样的错误在短时间内重复出现，则不记录
    if (now - lastLogTime < this.errorLogInterval) {
      return;
    }
    
    this.lastLoggedErrors.set(errorKey, now);
    
    if (level === 'error') {
      this.logger.error(`${type}: ${message}`);
    } else {
      this.logger.warn(`${type}: ${message}`);
    }
  }

  /**
   * 控制警告日志输出
   */
  private logControlledWarning(type: string, message: string) {
    this.logControlledError(type, message, 'warn');
  }

  /**
   * 清理错误日志计数
   */
  private cleanupErrorLogs() {
    const now = Date.now();
    for (const [key, time] of this.lastLoggedErrors.entries()) {
      if (now - time > this.errorLogInterval * 2) {
        this.lastLoggedErrors.delete(key);
      }
    }
  }

  /**
   * 检查是否应该记录警告
   */
  private shouldLogWarning(): boolean {
    const now = Date.now();
    if (now - this.lastWarningTime > this.warningInterval) {
      this.lastWarningTime = now;
      return true;
    }
    return false;
  }

  private async initializeConfigAsync() {
    try {
      await this.initializeConfig();
      // 启动定时任务，定期更新配置
      this.startConfigRefreshTask();
    } catch (error) {
      this.logControlledError('Apollo配置初始化', `Failed to initialize Apollo config: ${error.message}`);
      // 使用默认配置确保应用可以启动
      this.config = configuration;
    }
  }

  private startConfigRefreshTask() {
    // 每分钟检查一次配置是否需要更新
    setInterval(async () => {
      if (!this.circuitBreakerState.isOpen) {
        await this.fetchConfiguration();
      }
    }, this.cacheTimeout);
  }

  private async initializeConfig() {
    // 首先尝试加载熔断器状态
    await this.loadCircuitBreakerState();
    
    // 如果熔断器打开，直接使用缓存或默认配置
    if (this.circuitBreakerState.isOpen) {
      const cachedConfig = await this.loadFromCache();
      if (cachedConfig) {
        this.config = cachedConfig;
        if (this.shouldLogWarning()) {
          this.logControlledWarning('Apollo熔断器', 'Circuit breaker is open, using cached config');
        }
        return;
      }
      if (this.shouldLogWarning()) {
        this.logControlledWarning('Apollo熔断器', 'Circuit breaker is open, using default config');
      }
      return;
    }

    // 尝试从缓存加载配置
    const cachedConfig = await this.loadFromCache();
    if (cachedConfig) {
      this.config = cachedConfig;
      return;
    }

    // 如果缓存中没有，则从 Apollo 获取
    await this.fetchConfiguration();
  }

  private async loadCircuitBreakerState() {
    try {
      const state = await this.redisService.get(this.circuitBreakerKey);
      if (state) {
        const parsedState = JSON.parse(state);
        const now = Date.now();
        
        // 检查熔断器是否应该重置
        if (parsedState.isOpen && (now - parsedState.lastFailureTime > this.circuitBreakerTimeout)) {
          this.circuitBreakerState = {
            isOpen: false,
            lastFailureTime: 0,
            failureCount: 0,
          };
          await this.saveCircuitBreakerState();
          this.logger.log('Apollo熔断器已重置');
        } else {
          this.circuitBreakerState = parsedState;
          if (parsedState.isOpen && this.shouldLogWarning()) {
            this.logControlledWarning('Apollo熔断器', 'Circuit breaker is open, will use cached/default config');
          }
        }
      }
    } catch (error) {
      this.logControlledWarning('Apollo熔断器状态加载', `Failed to load circuit breaker state: ${error.message}`);
      // 使用默认状态，确保系统能够继续运行
      this.circuitBreakerState = {
        isOpen: false,
        lastFailureTime: 0,
        failureCount: 0,
      };
    }
  }

  private async saveCircuitBreakerState() {
    try {
      await this.redisService.set(
        this.circuitBreakerKey,
        JSON.stringify(this.circuitBreakerState),
        3600 // 1小时过期时间
      );
    } catch (error) {
      // 静默处理保存失败，不记录错误，确保不影响主逻辑
    }
  }

  private async loadFromCache(): Promise<any> {
    try {
      const cached = await this.redisService.get(this.cacheKey);
      if (cached) {
        const config = JSON.parse(cached);
        if (Date.now() - config.timestamp < this.cacheTimeout) {
          return config.data;
        }
      }
    } catch (error) {
      // 静默处理缓存加载失败
    }
    return null;
  }

  private async saveToCache(config: any) {
    try {
      const cacheData = {
        data: config,
        timestamp: Date.now(),
      };
      await this.redisService.set(this.cacheKey, JSON.stringify(cacheData), 7200); // 2小时过期时间
    } catch (error) {
      // 静默处理缓存保存失败，不影响主逻辑
    }
  }

  private async fetchConfiguration() {
    if (this.isFetching) {
      return;
    }

    // 如果熔断器打开，直接返回
    if (this.circuitBreakerState.isOpen) {
      return;
    }

    try {
      this.isFetching = true;
      let retryCount = 0;
      let success = false;

      while (retryCount < this.maxRetries && !success) {
        try {
          const url = `${configuration.apolloServicePath}/${configuration.appId}/${configuration.clusterName}/${configuration.namespaceName}`;
          const response = await this.http.get(url);
          
          if (response.data) {
            this.config = response.data;
            await this.saveToCache(this.config);
            this.lastFetchTime = Date.now();
            success = true;
            this.isConfigServiceAvailable = true;
            
            // 重置熔断器状态
            if (this.circuitBreakerState.isOpen || this.circuitBreakerState.failureCount > 0) {
              this.circuitBreakerState.isOpen = false;
              this.circuitBreakerState.failureCount = 0;
              await this.saveCircuitBreakerState();
              this.logger.log('Apollo配置服务已恢复');
            }
          }
        } catch (error) {
          retryCount++;
          if (retryCount === this.maxRetries) {
            throw error;
          }
          // 减少重试延迟
          await new Promise(resolve => setTimeout(resolve, retryCount * 500));
        }
      }
    } catch (error) {
      // 更新熔断器状态
      this.circuitBreakerState.failureCount++;
      this.circuitBreakerState.lastFailureTime = Date.now();
      
      // 如果连续失败次数达到阈值，打开熔断器
      if (this.circuitBreakerState.failureCount >= this.failureThreshold) {
        if (!this.circuitBreakerState.isOpen) {
          this.circuitBreakerState.isOpen = true;
          this.logControlledWarning('Apollo熔断器', 'Circuit breaker opened due to multiple failures');
        }
      }
      await this.saveCircuitBreakerState();

      // 尝试使用缓存中的配置
      const cachedConfig = await this.loadFromCache();
      if (cachedConfig) {
        this.config = cachedConfig;
      } else {
        // 如果缓存也没有，使用默认配置
        this.config = configuration;
      }
      
      // 只在配置服务从可用变为不可用时记录警告
      if (this.isConfigServiceAvailable) {
        this.logControlledWarning('Apollo配置降级', `Failed to fetch Apollo configuration: ${error.message}, using default`);
        this.isConfigServiceAvailable = false;
      }
    } finally {
      this.isFetching = false;
    }
  }

  getApolloConfig() {
    // 直接返回当前配置，不进行任何获取操作
    return this.config;
  }

  /**
   * 获取配置服务状态
   */
  getConfigServiceStatus() {
    return {
      available: this.isConfigServiceAvailable,
      circuitBreakerOpen: this.circuitBreakerState.isOpen,
      failureCount: this.circuitBreakerState.failureCount,
      lastFetchTime: this.lastFetchTime,
      usingCache: this.config !== configuration,
    };
  }
}