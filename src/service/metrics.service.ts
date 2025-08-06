import { Injectable, OnModuleInit } from '@nestjs/common';
import { 
  Counter, 
  Gauge, 
  Histogram, 
  Summary, 
  register 
} from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  // Counter: 计数器指标 - 只能增加
  private readonly httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'HTTP请求总数',
    labelNames: ['method', 'route', 'status_code'],
  });

  private readonly userOperationsTotal = new Counter({
    name: 'user_operations_total', 
    help: '用户操作总数',
    labelNames: ['operation', 'user_id'],
  });

  // Gauge: 仪表盘指标 - 可增可减
  private readonly activeUsersGauge = new Gauge({
    name: 'active_users_current',
    help: '当前活跃用户数',
  });

  private readonly dbConnectionsGauge = new Gauge({
    name: 'db_connections_current',
    help: '当前数据库连接数',
    labelNames: ['database', 'status'],
  });

  private readonly systemMemoryGauge = new Gauge({
    name: 'system_memory_usage_bytes',
    help: '系统内存使用量（字节）',
    labelNames: ['type'],
  });

  // Histogram: 直方图指标 - 用于响应时间分布
  private readonly httpRequestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP请求持续时间（秒）',
    labelNames: ['method', 'route'],
    buckets: [0.1, 0.5, 1, 2, 5, 10], // 自定义桶
  });

  private readonly dbQueryDuration = new Histogram({
    name: 'db_query_duration_seconds',
    help: '数据库查询持续时间（秒）',
    labelNames: ['operation', 'collection'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 5],
  });

  // Summary: 摘要指标 - 用于分位数统计
  private readonly apiResponseTime = new Summary({
    name: 'api_response_time_seconds',
    help: 'API响应时间摘要（秒）',
    labelNames: ['endpoint'],
    percentiles: [0.5, 0.9, 0.95, 0.99],
  });

  onModuleInit() {
    // 启动定时任务更新系统指标
    this.startMetricsCollection();
  }

  /**
   * 记录HTTP请求
   */
  recordHttpRequest(method: string, route: string, statusCode: number) {
    this.httpRequestsTotal
      .labels(method, route, statusCode.toString())
      .inc();
  }

  /**
   * 记录HTTP请求持续时间
   */
  recordHttpRequestDuration(method: string, route: string, duration: number) {
    this.httpRequestDuration
      .labels(method, route)
      .observe(duration);
  }

  /**
   * 记录API响应时间
   */
  recordApiResponseTime(endpoint: string, duration: number) {
    this.apiResponseTime
      .labels(endpoint)
      .observe(duration);
  }

  /**
   * 记录用户操作
   */
  recordUserOperation(operation: string, userId: string) {
    this.userOperationsTotal
      .labels(operation, userId)
      .inc();
  }

  /**
   * 设置活跃用户数
   */
  setActiveUsers(count: number) {
    this.activeUsersGauge.set(count);
  }

  /**
   * 设置数据库连接数
   */
  setDbConnections(database: string, status: string, count: number) {
    this.dbConnectionsGauge
      .labels(database, status)
      .set(count);
  }

  /**
   * 记录数据库查询时间
   */
  recordDbQueryDuration(operation: string, collection: string, duration: number) {
    this.dbQueryDuration
      .labels(operation, collection)
      .observe(duration);
  }

  /**
   * 更新系统内存指标
   */
  updateSystemMemoryMetrics() {
    const memUsage = process.memoryUsage();
    
    this.systemMemoryGauge.labels('rss').set(memUsage.rss);
    this.systemMemoryGauge.labels('heap_total').set(memUsage.heapTotal);
    this.systemMemoryGauge.labels('heap_used').set(memUsage.heapUsed);
    this.systemMemoryGauge.labels('external').set(memUsage.external);
  }

  /**
   * 启动指标收集定时任务
   */
  private startMetricsCollection() {
    // 每30秒更新一次系统指标
    setInterval(() => {
      this.updateSystemMemoryMetrics();
    }, 30000);

    console.log('✅ 自定义Prometheus指标收集已启动');
  }

  /**
   * 获取所有指标（Prometheus格式）
   */
  async getMetrics(): Promise<string> {
    return register.metrics();
  }

  /**
   * 清除所有指标
   */
  clearMetrics() {
    register.clear();
  }

  /**
   * 创建计时器辅助函数
   */
  createTimer() {
    const start = Date.now();
    return {
      end: () => (Date.now() - start) / 1000,
    };
  }

  /**
   * 装饰器：自动记录方法执行时间
   */
  static TimedMethod(metricName: string) {
    return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
      const method = descriptor.value;
      
      descriptor.value = async function (...args: any[]) {
        const start = Date.now();
        try {
          const result = await method.apply(this, args);
          const duration = (Date.now() - start) / 1000;
          
          // 这里可以记录成功的执行时间
          console.log(`方法 ${propertyName} 执行时间: ${duration}秒`);
          
          return result;
        } catch (error) {
          const duration = (Date.now() - start) / 1000;
          
          // 这里可以记录失败的执行时间
          console.log(`方法 ${propertyName} 执行失败，耗时: ${duration}秒`);
          
          throw error;
        }
      };
    };
  }
}