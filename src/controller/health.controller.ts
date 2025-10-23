import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService } from '@/service/health.service';

@ApiTags('健康检查')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: '基础健康检查' })
  async healthCheck() {
    return this.healthService.performHealthCheck();
  }

  @Get('detailed')
  @HttpCode(200)
  @ApiOperation({ summary: '详细健康检查' })
  async detailedHealthCheck() {
    return this.healthService.performDetailedHealthCheck();
  }

  @Get('metrics')
  @HttpCode(200)
  @ApiOperation({ summary: '性能指标' })
  async getMetrics() {
    return this.healthService.getPerformanceMetrics();
  }

  @Get('redis/pool')
  @HttpCode(200)
  @ApiOperation({ summary: 'Redis连接池详细状态' })
  async getRedisPoolStatus() {
    return this.healthService.getRedisPoolStatus();
  }

  @Get('cache/clear')
  @HttpCode(200)
  @ApiOperation({ summary: '清理缓存' })
  async clearCache() {
    return this.healthService.clearCache();
  }

  @Get('prometheus')
  @HttpCode(200)
  @ApiOperation({ summary: '获取Prometheus格式指标' })
  async getPrometheusMetrics() {
    return this.healthService.getPrometheusMetrics();
  }
}
