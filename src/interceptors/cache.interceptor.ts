import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

import { RedisService } from '@/service/redis.service';
import { Logger } from '@nestjs/common';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);
  private readonly defaultTtl = 300; // 默认缓存5分钟

  constructor(private readonly redisService: RedisService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url, query, body } = request;

    // 只缓存GET请求
    if (method !== 'GET') {
      return next.handle();
    }

    // 跳过不需要缓存的路径
    if (this.shouldSkipCache(url)) {
      return next.handle();
    }

    // 生成缓存键
    const cacheKey = this.generateCacheKey(url, query);

    try {
      // 检查缓存
      const cachedResult = await this.redisService.get(cacheKey);
      if (cachedResult) {
        this.logger.debug(`缓存命中: ${cacheKey}`);
        return of(JSON.parse(cachedResult));
      }

      // 执行原始请求并缓存结果
      return next.handle().pipe(
        tap(async (data) => {
          if (data && data.statusCode === 200) {
            const ttl = this.getTtlForPath(url);
            await this.redisService.set(cacheKey, JSON.stringify(data), ttl);
            this.logger.debug(`缓存设置: ${cacheKey}, TTL: ${ttl}s`);
          }
        })
      );
    } catch (error) {
      this.logger.error(`缓存操作失败: ${error.message}`);
      // 缓存失败时继续正常流程
      return next.handle();
    }
  }

  /**
   * 生成缓存键
   */
  private generateCacheKey(url: string, query: any): string {
    const queryString = Object.keys(query)
      .sort()
      .map(key => `${key}=${query[key]}`)
      .join('&');
    
    return `api:${url}${queryString ? `?${queryString}` : ''}`;
  }

  /**
   * 判断是否应该跳过缓存
   */
  private shouldSkipCache(url: string): boolean {
    const skipPatterns = [
      '/health',
      '/swagger',
      '/auth/checkToken',
      '/auth/logout',
      '/user/profile'  // 用户资料等需要实时数据的接口
    ];

    return skipPatterns.some(pattern => url.includes(pattern));
  }

  /**
   * 根据路径获取TTL
   */
  private getTtlForPath(url: string): number {
    // 不同类型的数据设置不同的缓存时间
    const ttlMap = {
      '/product/query': 600,      // 商品查询缓存10分钟
      '/product/': 300,           // 商品详情缓存5分钟
      '/api/': 1800,              // API配置缓存30分钟
      '/user/query': 300,         // 用户查询缓存5分钟
    };

    for (const [pattern, ttl] of Object.entries(ttlMap)) {
      if (url.includes(pattern)) {
        return ttl;
      }
    }

    return this.defaultTtl;
  }
} 