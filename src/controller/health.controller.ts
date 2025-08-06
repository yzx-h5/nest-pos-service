import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RedisService } from '@/service/redis.service';
import { ApolloConfigService } from '@/service/apollo.service';
import { MetricsService } from '@/service/metrics.service';

@ApiTags('健康检查')
@Controller('health')
export class HealthController {
  constructor(
    private readonly redisService: RedisService,
    private readonly apolloConfigService: ApolloConfigService,
    private readonly metricsService: MetricsService,
  ) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: '基础健康检查' })
  async healthCheck() {
    const startTime = Date.now();
    
    try {
      // 检查Redis连接
      const redisStatus = this.redisService.getConnectionStatus();
      const redisStats = this.redisService.getMemoryCacheStats();
      const redisConnectionStats = this.redisService.getConnectionStats();
      
      // 检查Apollo配置服务
      const apolloConfig = await this.apolloConfigService.getApolloConfig();
      const apolloStatus = this.apolloConfigService.getConfigServiceStatus();
      
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime}ms`,
        services: {
          redis: {
            status: redisStatus,
            memoryCache: redisStats,
            connectionPool: {
              status: redisConnectionStats.status,
              totalConnections: redisConnectionStats.totalConnections,
              usedConnections: redisConnectionStats.usedConnections,
              idleConnections: redisConnectionStats.idleConnections,
              healthScore: redisConnectionStats.failedCommands > 0 
                ? Math.max(0, 100 - (redisConnectionStats.failedCommands / redisConnectionStats.commandsProcessed) * 100)
                : 100,
            },
          },
          apollo: {
            status: apolloStatus.available ? 'connected' : 'fallback',
            circuitBreakerOpen: apolloStatus.circuitBreakerOpen,
            usingCache: apolloStatus.usingCache,
            failureCount: apolloStatus.failureCount,
          },
          database: {
            status: 'connected', // MongoDB连接状态
          },
        },
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          nodeVersion: process.version,
          platform: process.platform,
        },
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
        responseTime: `${Date.now() - startTime}ms`,
      };
    }
  }

  @Get('detailed')
  @HttpCode(200)
  @ApiOperation({ summary: '详细健康检查' })
  async detailedHealthCheck() {
    const startTime = Date.now();
    
    try {
      // Redis详细信息
      const redisInfo = await this.redisService.getMemoryInfo();
      const redisStats = this.redisService.getMemoryCacheStats();
      const redisConnectionStats = this.redisService.getConnectionStats();
      
      // Apollo详细信息
      const apolloStatus = this.apolloConfigService.getConfigServiceStatus();
      
      // 系统详细信息
      const memoryUsage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        responseTime: `${Date.now() - startTime}ms`,
        services: {
          redis: {
            status: this.redisService.getConnectionStatus(),
            memoryInfo: redisInfo,
            memoryCache: redisStats,
            connectionPool: redisConnectionStats,
          },
          apollo: {
            ...apolloStatus,
            config: await this.apolloConfigService.getApolloConfig(),
          },
        },
        system: {
          uptime: process.uptime(),
          memory: {
            rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
            heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
            heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
            external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`,
          },
          cpu: cpuUsage,
          nodeVersion: process.version,
          platform: process.platform,
          arch: process.arch,
        },
        performance: {
          eventLoopDelay: process.hrtime(),
          processId: process.pid,
          memoryUsagePercent: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
        },
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
        responseTime: `${Date.now() - startTime}ms`,
      };
    }
  }

  @Get('metrics')
  @HttpCode(200)
  @ApiOperation({ summary: '性能指标' })
  async getMetrics() {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const redisStats = this.redisService.getMemoryCacheStats();
    const redisConnectionStats = this.redisService.getConnectionStats();
    
    return {
      timestamp: new Date().toISOString(),
      metrics: {
        system: {
          uptime: process.uptime(),
          memory: {
            rss: memoryUsage.rss,
            heapTotal: memoryUsage.heapTotal,
            heapUsed: memoryUsage.heapUsed,
            external: memoryUsage.external,
            heapUsedPercent: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
          },
          cpu: {
            user: cpuUsage.user,
            system: cpuUsage.system,
          },
        },
        cache: {
          redis: {
            status: this.redisService.getConnectionStatus(),
            connectionPool: {
              totalConnections: redisConnectionStats.totalConnections,
              usedConnections: redisConnectionStats.usedConnections,
              idleConnections: redisConnectionStats.idleConnections,
              maxConnections: redisConnectionStats.maxConnections,
              minConnections: redisConnectionStats.minConnections,
              poolUtilization: (redisConnectionStats.usedConnections / redisConnectionStats.maxConnections) * 100,
              commandsProcessed: redisConnectionStats.commandsProcessed,
              failedCommands: redisConnectionStats.failedCommands,
              averageResponseTime: redisConnectionStats.averageResponseTime,
              successRate: redisConnectionStats.commandsProcessed > 0 
                ? ((redisConnectionStats.commandsProcessed - redisConnectionStats.failedCommands) / redisConnectionStats.commandsProcessed) * 100 
                : 100,
            },
          },
          memory: {
            size: redisStats.size,
            maxSize: redisStats.maxSize,
            usage: (redisStats.size / redisStats.maxSize) * 100,
          },
        },
        application: {
          nodeVersion: process.version,
          platform: process.platform,
          arch: process.arch,
          pid: process.pid,
        },
      },
    };
  }

  @Get('redis/pool')
  @HttpCode(200)
  @ApiOperation({ summary: 'Redis连接池详细状态' })
  async getRedisPoolStatus() {
    try {
      const connectionStats = this.redisService.getConnectionStats();
      const memoryInfo = await this.redisService.getMemoryInfo();
      const memoryCacheStats = this.redisService.getMemoryCacheStats();
      
      return {
        status: 'success',
        timestamp: new Date().toISOString(),
        redis: {
          connectionPool: {
            ...connectionStats,
            poolUtilization: (connectionStats.usedConnections / connectionStats.maxConnections) * 100,
            connectionEfficiency: connectionStats.connectionsCreated > 0 
              ? ((connectionStats.connectionsCreated - connectionStats.connectionsDestroyed) / connectionStats.connectionsCreated) * 100 
              : 100,
            successRate: connectionStats.commandsProcessed > 0 
              ? ((connectionStats.commandsProcessed - connectionStats.failedCommands) / connectionStats.commandsProcessed) * 100 
              : 100,
          },
          memoryInfo,
          memoryCache: memoryCacheStats,
          recommendations: this.getRedisRecommendations(connectionStats, memoryCacheStats),
        },
      };
    } catch (error) {
      return {
        status: 'error',
        message: '获取Redis连接池状态失败',
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('cache/clear')
  @HttpCode(200)
  @ApiOperation({ summary: '清理缓存' })
  async clearCache() {
    try {
      this.redisService.clearMemoryCache();
      
      return {
        status: 'success',
        message: '缓存已清理',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: '清理缓存失败',
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('prometheus')
  @HttpCode(200)
  @ApiOperation({ summary: '获取Prometheus格式指标' })
  async getPrometheusMetrics() {
    try {
      // 更新一下系统指标
      this.metricsService.updateSystemMemoryMetrics();
      
      // 设置当前活跃用户数（这里可以从实际业务逻辑中获取）
      // this.metricsService.setActiveUsers(100);
      
      // 获取Prometheus格式的指标
      const metrics = await this.metricsService.getMetrics();
      
      return metrics;
    } catch (error) {
      return `# 获取指标失败: ${error.message}`;
    }
  }

  /**
   * 获取Redis性能建议
   */
  private getRedisRecommendations(connectionStats: any, memoryCacheStats: any): string[] {
    const recommendations = [];
    
    // 连接池使用率建议
    const poolUtilization = (connectionStats.usedConnections / connectionStats.maxConnections) * 100;
    if (poolUtilization > 80) {
      recommendations.push('连接池使用率过高，建议增加最大连接数');
    } else if (poolUtilization < 20 && connectionStats.maxConnections > connectionStats.minConnections) {
      recommendations.push('连接池使用率较低，可以考虑减少最大连接数以节省资源');
    }
    
    // 错误率建议
    const errorRate = connectionStats.commandsProcessed > 0 
      ? (connectionStats.failedCommands / connectionStats.commandsProcessed) * 100 
      : 0;
    if (errorRate > 5) {
      recommendations.push('Redis命令错误率过高，建议检查网络连接和Redis服务状态');
    }
    
    // 响应时间建议
    if (connectionStats.averageResponseTime > 100) {
      recommendations.push('Redis平均响应时间过长，建议检查网络延迟和Redis性能');
    }
    
    // 内存缓存建议
    if (memoryCacheStats.usagePercent > 90) {
      recommendations.push('内存缓存使用率过高，建议增加内存缓存大小或优化缓存策略');
    }
    
    if (memoryCacheStats.expiredEntries > memoryCacheStats.size * 0.1) {
      recommendations.push('过期缓存条目较多，建议调整缓存过期时间');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Redis连接池运行状态良好');
    }
    
    return recommendations;
  }
} 