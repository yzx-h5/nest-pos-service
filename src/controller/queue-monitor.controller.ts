import { Controller, Get, UseGuards, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { QueueHealthService } from '@/service/queue-health.service';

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
    private readonly queueHealthService: QueueHealthService,
  ) {}

  /**
   * 获取并发队列统计信息
   */
  @Get('concurrent/stats')
  @HttpCode(200)
  @ApiOperation({ summary: '获取并发队列统计信息' })
  @ApiResponse({ status: 200, description: '返回队列统计信息和性能指标' })
  async getConcurrentStats() {
    const stats = await this.queueHealthService.getConcurrentStats();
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
    const stats = await this.queueHealthService.getStandardStats();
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
    const health = await this.queueHealthService.getQueueHealth();
    return {
      statusCode: 200,
      message: '健康检查完成',
      data: health,
    };
  }
}

