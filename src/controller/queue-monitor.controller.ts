import { Controller, Get, UseGuards, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { ConcurrentReviewService } from '@/service/concurrent-review.service';
import { AutoReviewProcessorService } from '@/service/auto-review.service';

/**
 * 队列监控控制器
 * 提供队列状态和性能监控接口
 */
@ApiTags('队列监控')
@ApiHeader({
  name: 'Authorization',
  description: 'Bearer token',
  required: true,
})
@Controller('queue-monitor')
@UseGuards(JwtAuthGuard)
export class QueueMonitorController {
  constructor(
    private readonly concurrentReviewService: ConcurrentReviewService,
    private readonly autoReviewService: AutoReviewProcessorService,
  ) {}

  /**
   * 获取并发队列统计信息
   */
  @Get('concurrent/stats')
  @HttpCode(200)
  @ApiOperation({ summary: '获取并发队列统计信息' })
  @ApiResponse({ status: 200, description: '返回队列统计信息和性能指标' })
  async getConcurrentStats() {
    const stats = await this.concurrentReviewService.getStats();
    return {
      statusCode: 200,
      message: '获取统计信息成功',
      data: stats,
    };
  }

  /**
   * 获取标准队列统计信息
   */
  @Get('standard/stats')
  @HttpCode(200)
  @ApiOperation({ summary: '获取标准队列统计信息' })
  @ApiResponse({ status: 200, description: '返回标准队列统计信息' })
  async getStandardStats() {
    const stats = await this.autoReviewService.getQueueStats();
    return {
      statusCode: 200,
      message: '获取统计信息成功',
      data: stats,
    };
  }

  /**
   * 获取队列健康状态
   */
  @Get('health')
  @HttpCode(200)
  @ApiOperation({ summary: '获取队列健康状态' })
  @ApiResponse({ status: 200, description: '返回队列健康状态' })
  async getQueueHealth() {
    const stats = await this.concurrentReviewService.getStats();
    
    const health = {
      status: 'healthy',
      checks: {
        productQueue: this.checkQueueHealth(stats.productQueue),
        fileQueue: this.checkQueueHealth(stats.fileQueue),
        performance: this.checkPerformance(stats.performanceMetrics),
      },
      timestamp: new Date().toISOString(),
    };

    // 如果任何一个检查失败，整体状态为不健康
    if (Object.values(health.checks).some(check => check.status !== 'ok')) {
      health.status = 'unhealthy';
    }

    return {
      statusCode: 200,
      message: '健康检查完成',
      data: health,
    };
  }

  /**
   * 检查队列健康状态
   */
  private checkQueueHealth(queueStats: any) {
    const warnings: string[] = [];
    
    // 检查待处理任务是否过多
    if (queueStats.waiting > 100) {
      warnings.push(`待处理任务过多: ${queueStats.waiting}`);
    }
    
    // 检查失败任务比例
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
   * 检查性能
   */
  private checkPerformance(metrics: any) {
    const warnings: string[] = [];
    
    // 检查产品审核平均时间
    if (metrics['product-review']?.avg > 30000) {
      warnings.push(`产品审核平均耗时过长: ${(metrics['product-review'].avg / 1000).toFixed(2)}秒`);
    }
    
    // 检查文件审核平均时间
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

