import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@/service/redis.service';
import { QueueJob, QueueConcurrencyConfig, QueueStats, TaskContext } from '@/domain/queue';

/**
 * 并发队列管理器
 * 支持多任务并发处理，提高审核效率
 */
@Injectable()
export class ConcurrentQueueManager {
  private readonly logger = new Logger(ConcurrentQueueManager.name);
  private processingTasks: Map<string, TaskContext> = new Map();
  private taskMetrics: Map<string, number[]> = new Map(); // 存储任务处理时间
  
  constructor(private readonly redisService: RedisService) {}

  /**
   * 添加任务到队列
   */
  async addJob<T = unknown>(
    queueName: string,
    jobType: string,
    data: T,
    options: {
      priority?: number;
      delay?: number;
      maxAttempts?: number;
    } = {}
  ): Promise<string> {
    const jobId = this.generateJobId();
    const job: QueueJob = {
      id: jobId,
      type: jobType,
      data,
      priority: options.priority || 0,
      attempts: 0,
      maxAttempts: options.maxAttempts || 3,
      createdAt: Date.now(),
      processAfter: options.delay ? Date.now() + options.delay : undefined,
    };

    // 存储任务数据
    await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    
    // 根据优先级添加到队列
    // 高优先级任务添加到队列头部
    if (options.priority && options.priority > 0) {
      await this.redisService.lpush(`${queueName}:waiting`, jobId);
    } else {
      await this.redisService.rpush(`${queueName}:waiting`, jobId);
    }

    this.logger.log(`任务已添加到队列 ${queueName}: ${jobId} (类型: ${jobType}, 优先级: ${options.priority || 0})`);
    return jobId;
  }

  /**
   * 批量获取多个任务（用于并发处理）
   */
  async getNextJobs(queueName: string, count: number): Promise<QueueJob[]> {
    const jobs: QueueJob[] = [];
    
    for (let i = 0; i < count; i++) {
      const job = await this.getNextJob(queueName);
      if (!job) {
        break; // 没有更多任务
      }
      jobs.push(job);
    }
    
    return jobs;
  }

  /**
   * 获取下一个要处理的任务
   */
  async getNextJob(queueName: string): Promise<QueueJob | null> {
    // 从待处理队列中获取任务（从队列头部获取，保证高优先级任务先处理）
    const jobId = await this.redisService.lpop(`${queueName}:waiting`);
    if (!jobId) {
      return null;
    }

    // 添加到处理中队列
    await this.redisService.lpush(`${queueName}:processing`, jobId);
    
    // 获取任务数据
    const jobData = await this.redisService.hget(`${queueName}:jobs`, jobId);
    if (!jobData) {
      // 任务数据不存在，清理
      await this.removeFromProcessing(queueName, jobId);
      return null;
    }

    const job: QueueJob = JSON.parse(jobData);
    
    // 检查是否需要延迟处理
    if (job.processAfter && job.processAfter > Date.now()) {
      // 重新放回队列尾部
      await this.removeFromProcessing(queueName, jobId);
      await this.redisService.rpush(`${queueName}:waiting`, jobId);
      return null;
    }
    
    job.attempts++;
    
    // 更新任务数据
    await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    
    // 记录任务开始处理
    this.processingTasks.set(jobId, {
      jobId,
      jobType: job.type,
      startTime: Date.now(),
    });
    
    return job;
  }

  /**
   * 完成任务
   */
  async completeJob(queueName: string, jobId: string): Promise<void> {
    // 记录任务处理时间
    const taskContext = this.processingTasks.get(jobId);
    if (taskContext) {
      const processingTime = Date.now() - taskContext.startTime;
      this.recordMetric(taskContext.jobType, processingTime);
      this.processingTasks.delete(jobId);
    }
    
    // 从处理中队列移除
    await this.removeFromProcessing(queueName, jobId);
    // 添加到已完成队列
    await this.redisService.lpush(`${queueName}:completed`, jobId);
    // 删除任务数据
    await this.redisService.hdel(`${queueName}:jobs`, jobId);

    this.logger.debug(`任务已完成: ${jobId}`);
  }

  /**
   * 任务失败，重新加入队列或标记为失败
   */
  async failJob(queueName: string, jobId: string, error: string): Promise<void> {
    // 清理处理中的任务记录
    this.processingTasks.delete(jobId);
    
    // 从处理中队列移除
    await this.removeFromProcessing(queueName, jobId);
    
    // 获取任务数据
    const jobData = await this.redisService.hget(`${queueName}:jobs`, jobId);
    if (!jobData) {
      return;
    }

    const job: QueueJob = JSON.parse(jobData);
    
    if (job.attempts >= job.maxAttempts) {
      // 超过最大重试次数，标记为失败
      await this.redisService.lpush(`${queueName}:failed`, jobId);
      this.logger.error(`任务失败，超过最大重试次数: ${jobId}, 错误: ${error}`);
    } else {
      // 重新加入队列尾部（降低优先级）
      await this.redisService.rpush(`${queueName}:waiting`, jobId);
      await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
      this.logger.warn(`任务重新加入队列: ${jobId}, 尝试次数: ${job.attempts}/${job.maxAttempts}`);
    }
  }

  /**
   * 获取队列状态（增强版，包含更多统计信息）
   */
  async getQueueStats(queueName: string): Promise<QueueStats> {
    const [waiting, processing, completed, failed] = await Promise.all([
      this.redisService.llen(`${queueName}:waiting`),
      this.redisService.llen(`${queueName}:processing`),
      this.redisService.llen(`${queueName}:completed`),
      this.redisService.llen(`${queueName}:failed`),
    ]);

    // 计算平均处理时间
    const allMetrics = Array.from(this.taskMetrics.values()).flat();
    const averageProcessingTime = allMetrics.length > 0
      ? allMetrics.reduce((a, b) => a + b, 0) / allMetrics.length
      : 0;

    return {
      waiting,
      processing,
      completed,
      failed,
      activeWorkers: this.processingTasks.size,
      averageProcessingTime: Math.round(averageProcessingTime),
    };
  }

  /**
   * 获取当前正在处理的任务数
   */
  getActiveTaskCount(): number {
    return this.processingTasks.size;
  }

  /**
   * 清理旧的已完成和失败的任务
   */
  async cleanOldJobs(queueName: string, keepCount: number = 1000): Promise<void> {
    try {
      // 清理已完成的任务
      const completedCount = await this.redisService.llen(`${queueName}:completed`);
      if (completedCount > keepCount) {
        const removeCount = completedCount - keepCount;
        for (let i = 0; i < removeCount; i++) {
          const jobId = await this.redisService.rpop(`${queueName}:completed`);
          if (jobId) {
            await this.redisService.hdel(`${queueName}:jobs`, jobId);
          }
        }
      }

      // 清理失败的任务
      const failedCount = await this.redisService.llen(`${queueName}:failed`);
      if (failedCount > keepCount) {
        const removeCount = failedCount - keepCount;
        for (let i = 0; i < removeCount; i++) {
          const jobId = await this.redisService.rpop(`${queueName}:failed`);
          if (jobId) {
            await this.redisService.hdel(`${queueName}:jobs`, jobId);
          }
        }
      }

      this.logger.log(`队列清理完成: ${queueName}`);
    } catch (error) {
      this.logger.error(`队列清理失败: ${queueName}`, error);
    }
  }

  /**
   * 清理超时的处理中任务
   */
  async cleanTimeoutJobs(queueName: string, timeoutMs: number = 300000): Promise<void> {
    const now = Date.now();
    const timeoutTasks: string[] = [];
    
    // 检查超时任务
    this.processingTasks.forEach((context, jobId) => {
      if (now - context.startTime > timeoutMs) {
        timeoutTasks.push(jobId);
      }
    });

    // 处理超时任务
    for (const jobId of timeoutTasks) {
      this.logger.warn(`检测到超时任务，将重新加入队列: ${jobId}`);
      await this.failJob(queueName, jobId, '任务处理超时');
    }

    if (timeoutTasks.length > 0) {
      this.logger.log(`清理了 ${timeoutTasks.length} 个超时任务`);
    }
  }

  /**
   * 记录性能指标
   */
  private recordMetric(jobType: string, processingTime: number): void {
    if (!this.taskMetrics.has(jobType)) {
      this.taskMetrics.set(jobType, []);
    }
    
    const metrics = this.taskMetrics.get(jobType);
    metrics.push(processingTime);
    
    // 只保留最近100条记录
    if (metrics.length > 100) {
      metrics.shift();
    }
  }

  /**
   * 获取性能指标
   */
  getMetrics(jobType?: string): Record<string, { avg: number; min: number; max: number; count: number }> {
    const result: Record<string, { avg: number; min: number; max: number; count: number }> = {};
    
    const types = jobType ? [jobType] : Array.from(this.taskMetrics.keys());
    
    for (const type of types) {
      const metrics = this.taskMetrics.get(type) || [];
      if (metrics.length > 0) {
        result[type] = {
          avg: Math.round(metrics.reduce((a, b) => a + b, 0) / metrics.length),
          min: Math.min(...metrics),
          max: Math.max(...metrics),
          count: metrics.length,
        };
      }
    }
    
    return result;
  }

  /**
   * 从处理中队列移除任务
   */
  private async removeFromProcessing(queueName: string, jobId: string): Promise<void> {
    const processingKey = `${queueName}:processing`;
    const tempKey = `${queueName}:processing:temp`;
    
    try {
      // 将除了要删除的jobId之外的所有任务移到临时队列
      let item;
      while ((item = await this.redisService.rpop(processingKey)) !== null) {
        if (item !== jobId) {
          await this.redisService.lpush(tempKey, item);
        }
      }
      
      // 将临时队列的内容移回原队列
      while ((item = await this.redisService.rpop(tempKey)) !== null) {
        await this.redisService.lpush(processingKey, item);
      }
    } catch (error) {
      this.logger.error(`从处理队列移除任务失败: ${jobId}`, error);
    }
  }

  /**
   * 生成任务ID
   */
  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

