import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@/service/redis.service';
import { QueueJob } from '@/domain/queue';

@Injectable()
export class QueueManager {
  private readonly logger = new Logger(QueueManager.name);
  constructor(private readonly redisService: RedisService) {}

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

    await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    await this.redisService.lpush(`${queueName}:waiting`, jobId);

    return jobId;
  }

  async getNextJob(queueName: string): Promise<QueueJob | null> {
    const jobId = await this.redisService.rpop(`${queueName}:waiting`);
    if (!jobId) {
      return null;
    }

    await this.redisService.lpush(`${queueName}:processing`, jobId);
    
    const jobData = await this.redisService.hget(`${queueName}:jobs`, jobId);
    if (!jobData) {
      await this.removeFromProcessing(queueName, jobId);
      return null;
    }

    const job: QueueJob = JSON.parse(jobData);
    job.attempts++;
    await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    
    return job;
  }

  async completeJob(queueName: string, jobId: string): Promise<void> {
    await this.removeFromProcessing(queueName, jobId);
    await this.redisService.lpush(`${queueName}:completed`, jobId);
    await this.redisService.hdel(`${queueName}:jobs`, jobId);
  }

  async failJob(queueName: string, jobId: string, error: string): Promise<void> {
    await this.removeFromProcessing(queueName, jobId);
    
    const jobData = await this.redisService.hget(`${queueName}:jobs`, jobId);
    if (!jobData) {
      return;
    }

    const job: QueueJob = JSON.parse(jobData);
    
    if (job.attempts >= job.maxAttempts) {
      await this.redisService.lpush(`${queueName}:failed`, jobId);
      this.logger.error(`任务失败，超过最大重试次数: ${jobId}, 错误: ${error}`);
    } else {
      await this.redisService.lpush(`${queueName}:waiting`, jobId);
      await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    }
  }

  async getQueueStats(queueName: string): Promise<{
    waiting: number;
    processing: number;
    completed: number;
    failed: number;
  }> {
    const [waiting, processing, completed, failed] = await Promise.all([
      this.redisService.llen(`${queueName}:waiting`),
      this.redisService.llen(`${queueName}:processing`),
      this.redisService.llen(`${queueName}:completed`),
      this.redisService.llen(`${queueName}:failed`),
    ]);

    return { waiting, processing, completed, failed };
  }

  async cleanOldJobs(queueName: string, keepCount: number = 1000): Promise<void> {
    try {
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
    } catch (error) {
      this.logger.error(`队列清理失败: ${queueName}`, error);
    }
  }

  private async removeFromProcessing(queueName: string, jobId: string): Promise<void> {
    const processingKey = `${queueName}:processing`;
    const tempKey = `${queueName}:processing:temp`;
    
    try {
      let item;
      while ((item = await this.redisService.rpop(processingKey)) !== null) {
        if (item !== jobId) {
          await this.redisService.lpush(tempKey, item);
        }
      }
      
      while ((item = await this.redisService.rpop(tempKey)) !== null) {
        await this.redisService.lpush(processingKey, item);
      }
    } catch (error) {
      this.logger.error(`从处理队列移除任务失败: ${jobId}`, error);
    }
  }

  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
} 