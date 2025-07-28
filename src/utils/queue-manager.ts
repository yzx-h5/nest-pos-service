import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '@/service/redis.service';

export interface QueueJob {
  id: string;
  type: string;
  data: any;
  priority: number;
  attempts: number;
  maxAttempts: number;
  createdAt: number;
  processAfter?: number;
}

@Injectable()
export class QueueManager {
  private readonly logger = new Logger(QueueManager.name);
  
  constructor(private readonly redisService: RedisService) {}

  /**
   * 添加任务到队列
   */
  async addJob(
    queueName: string,
    jobType: string,
    data: any,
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
    
    // 添加到待处理队列 - 暂时使用列表代替有序集合
    await this.redisService.lpush(`${queueName}:waiting`, jobId);

    this.logger.log(`任务已添加到队列 ${queueName}: ${jobId} (类型: ${jobType})`);
    return jobId;
  }

  /**
   * 获取下一个要处理的任务
   */
  async getNextJob(queueName: string): Promise<QueueJob | null> {
    // 从待处理队列中获取任务
    const jobId = await this.redisService.rpop(`${queueName}:waiting`);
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
    job.attempts++;
    
    // 更新任务数据
    await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
    
    return job;
  }

  /**
   * 完成任务
   */
  async completeJob(queueName: string, jobId: string): Promise<void> {
    // 从处理中队列移除
    await this.removeFromProcessing(queueName, jobId);
    // 添加到已完成队列
    await this.redisService.lpush(`${queueName}:completed`, jobId);
    // 删除任务数据
    await this.redisService.hdel(`${queueName}:jobs`, jobId);

    this.logger.log(`任务已完成: ${jobId}`);
  }

  /**
   * 任务失败，重新加入队列或标记为失败
   */
  async failJob(queueName: string, jobId: string, error: string): Promise<void> {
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
      // 重新加入队列
      await this.redisService.lpush(`${queueName}:waiting`, jobId);
      await this.redisService.hset(`${queueName}:jobs`, jobId, JSON.stringify(job));
      this.logger.warn(`任务重新加入队列: ${jobId}, 尝试次数: ${job.attempts}/${job.maxAttempts}`);
    }
  }

  /**
   * 获取队列状态
   */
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

  /**
   * 清理旧的已完成和失败的任务
   */
  async cleanOldJobs(queueName: string, keepCount: number = 1000): Promise<void> {
    try {
      // 清理已完成的任务，只保留最新的keepCount个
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
   * 从处理中队列移除任务
   */
  private async removeFromProcessing(queueName: string, jobId: string): Promise<void> {
    // 由于Redis列表不支持按值删除，我们需要遍历并重建列表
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