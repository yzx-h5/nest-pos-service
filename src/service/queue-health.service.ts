import { Injectable, Logger } from '@nestjs/common';
import { ConcurrentReviewService } from '@/service/concurrent-review.service';
import { AutoReviewProcessorService } from '@/service/auto-review.service';
import { QueueHealthCheck, HealthStatus, QueueStats, PerformanceMetrics } from '@/domain/queue';

@Injectable()
export class QueueHealthService {
  private readonly logger = new Logger(QueueHealthService.name);

  constructor(
    private readonly concurrentReviewService: ConcurrentReviewService,
    private readonly autoReviewService: AutoReviewProcessorService,
  ) {}

  /**
   * 获取并发队列统计信息
   */
  async getConcurrentStats() {
    return await this.concurrentReviewService.getStats();
  }

  /**
   * 获取标准队列统计信息
   */
  async getStandardStats() {
    return await this.autoReviewService.getQueueStats();
  }

  /**
   * 获取队列健康状态
   */
  async getQueueHealth(): Promise<HealthStatus> {
    const stats = await this.concurrentReviewService.getStats();
    
    const health: HealthStatus = {
      status: 'healthy',
      checks: {
        productQueue: this.checkQueueHealth(stats.productQueue),
        fileQueue: this.checkQueueHealth(stats.fileQueue),
        performance: this.checkPerformance(stats.performanceMetrics),
      },
      timestamp: new Date().toISOString(),
    };
    if (Object.values(health.checks).some(check => check.status !== 'ok')) {
      health.status = 'unhealthy';
    }

    return health;
  }

  /**
   * 检查队列健康状态
   */
  private checkQueueHealth(queueStats: QueueStats): QueueHealthCheck {
    const warnings: string[] = [];
    if (queueStats.waiting > 100) {
      warnings.push(`待处理任务过多: ${queueStats.waiting}`);
    }
    const total = queueStats.completed + queueStats.failed;
    if (total > 0) {
      const failureRate = (queueStats.failed / total) * 100;
      if (failureRate > 10) {
        warnings.push(`失败率过高: ${failureRate.toFixed(2)}%`);
      }
    }

    return {
      status: warnings.length === 0 ? 'ok' : 'warning',
      warnings,
      stats: queueStats,
    };
  }

  /**
   * 检查性能指标
   */
  private checkPerformance(metrics: PerformanceMetrics): QueueHealthCheck {
    const warnings: string[] = [];
    if (metrics['product-review']?.avg > 30000) {
      warnings.push(`产品审核平均耗时过长: ${(metrics['product-review'].avg / 1000).toFixed(2)}秒`);
    }
    if (metrics['file-review']?.avg > 15000) {
      warnings.push(`文件审核平均耗时过长: ${(metrics['file-review'].avg / 1000).toFixed(2)}秒`);
    }

    return {
      status: warnings.length === 0 ? 'ok' : 'warning',
      warnings,
      metrics,
    };
  }
}

