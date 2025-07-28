import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject, forwardRef } from '@nestjs/common';
import { QueueManager, QueueJob } from '@/utils/queue-manager';
import { AutoReviewUtils, ProductReviewData, ReviewResult } from '@/utils/auto-review.utils';
import { ProductDAO } from '@/db/service/product-dao';
import { ProductStatus } from '@/domain/product/product.types';

@Injectable()
export class AutoReviewProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutoReviewProcessorService.name);
  private readonly queueName = 'product-review';
  private processingInterval?: NodeJS.Timeout;
  private isProcessing = false;

  constructor(
    private readonly queueManager: QueueManager,
    private readonly autoReviewUtils: AutoReviewUtils,
    @Inject(forwardRef(() => ProductDAO))
    private readonly productDAO: ProductDAO,
  ) {}

  async onModuleInit() {
    this.logger.log('自动审核处理器服务启动');
    this.startProcessing();
  }

  async onModuleDestroy() {
    this.logger.log('自动审核处理器服务停止');
    this.stopProcessing();
  }

  /**
   * 开始处理队列
   */
  private startProcessing(): void {
    // 每5秒检查一次队列
    this.processingInterval = setInterval(async () => {
      if (!this.isProcessing) {
        await this.processQueue();
      }
    }, 5000);

    this.logger.log('队列处理器已启动，每5秒检查一次队列');
  }

  /**
   * 停止处理队列
   */
  private stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = undefined;
    }
  }

  /**
   * 处理队列中的任务
   */
  private async processQueue(): Promise<void> {
    this.isProcessing = true;

    try {
      while (true) {
        const job = await this.queueManager.getNextJob(this.queueName);
        if (!job) {
          break; // 没有待处理的任务
        }

        await this.processJob(job);
      }
    } catch (error) {
      this.logger.error('处理队列时发生错误', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * 处理单个任务
   */
  private async processJob(job: QueueJob): Promise<void> {
    this.logger.log(`开始处理任务: ${job.id}, 类型: ${job.type}`);

    try {
      switch (job.type) {
        case 'product-review':
          await this.processProductReview(job);
          break;
        default:
          this.logger.warn(`未知的任务类型: ${job.type}`);
          await this.queueManager.failJob(this.queueName, job.id, '未知的任务类型');
          return;
      }

      await this.queueManager.completeJob(this.queueName, job.id);
      this.logger.log(`任务处理完成: ${job.id}`);
    } catch (error) {
      this.logger.error(`任务处理失败: ${job.id}`, error);
      await this.queueManager.failJob(this.queueName, job.id, error.message);
    }
  }

  /**
   * 处理产品审核任务
   */
  private async processProductReview(job: QueueJob): Promise<void> {
    const productData: ProductReviewData = job.data;
    
    this.logger.log(`开始审核产品: ${productData.pid}`);

    try {
      // 执行自动审核
      const reviewResult: ReviewResult = await this.autoReviewUtils.reviewProduct(productData);

      // 根据审核结果更新产品状态
      const newStatus = this.autoReviewUtils.getProductStatusFromReview(reviewResult);
      
      // 更新产品状态
      const updateData: any = {
        pid: productData.pid,
        status: newStatus,
        role: 'admin' // 系统自动审核使用管理员权限
      };

      // 如果审核不通过或需要人工审核，添加审核备注
      if (!reviewResult.approved || newStatus === ProductStatus.UNDER_REVIEW) {
        updateData.reviewNote = reviewResult.reason;
        if (reviewResult.suggestions && reviewResult.suggestions.length > 0) {
          updateData.reviewNote += `\n改进建议: ${reviewResult.suggestions.join('; ')}`;
        }
      } else {
        // 如果审核通过，清空之前的审核备注
        updateData.reviewNote = null;
      }

      await this.productDAO.updateProductStatus(updateData);

      // 记录审核结果
      this.logger.log(`产品 ${productData.pid} 审核完成`, {
        pid: productData.pid,
        score: reviewResult.score,
        approved: reviewResult.approved,
        status: newStatus,
        reason: reviewResult.reason,
        riskLevel: reviewResult.riskLevel
      });

      // 如果需要人工审核，发送通知
      if (newStatus === ProductStatus.UNDER_REVIEW) {
        await this.notifyManualReview(productData, reviewResult);
      }

    } catch (error) {
      this.logger.error(`产品审核失败: ${productData.pid}`, error);
      
      // AI接口挂了，设置产品状态为需要人工审核
      const updateData: any = {
        pid: productData.pid,
        status: ProductStatus.UNDER_REVIEW,
        reviewNote: `AI审核服务暂时不可用，需要人工审核。错误信息: ${error.message}`,
        role: 'admin'
      };
      
      try {
        await this.productDAO.updateProductStatus(updateData);
        this.logger.log(`产品 ${productData.pid} 已设置为需要人工审核（AI服务不可用）`);
      } catch (updateError) {
        this.logger.error(`更新产品状态失败: ${productData.pid}`, updateError);
        throw updateError;
      }
      
      throw error;
    }
  }

  /**
   * 发送人工审核通知
   */
  private async notifyManualReview(productData: ProductReviewData, reviewResult: ReviewResult): Promise<void> {
    // 这里可以实现发送邮件、消息等通知逻辑
    this.logger.warn(`产品需要人工审核: ${productData.pid}`, {
      pid: productData.pid,
      productName: productData.productName,
      score: reviewResult.score,
      reason: reviewResult.reason,
      suggestions: reviewResult.suggestions
    });

    // TODO: 集成邮件或消息通知系统
    // await this.emailService.sendManualReviewNotification(productData, reviewResult);
  }

  /**
   * 添加产品审核任务到队列
   */
  async addProductReviewJob(productData: ProductReviewData, priority: number = 0): Promise<string> {
    return await this.queueManager.addJob(
      this.queueName,
      'product-review',
      productData,
      {
        priority,
        maxAttempts: 3,
      }
    );
  }

  /**
   * 获取队列统计信息
   */
  async getQueueStats() {
    const stats = await this.queueManager.getQueueStats(this.queueName);
    return {
      ...stats,
      queueName: this.queueName,
      isProcessing: this.isProcessing,
    };
  }

  /**
   * 清理旧任务
   */
  async cleanOldJobs(): Promise<void> {
    await this.queueManager.cleanOldJobs(this.queueName, 500);
  }

  /**
   * 手动触发队列处理（用于测试或管理）
   */
  async triggerProcessing(): Promise<void> {
    if (!this.isProcessing) {
      await this.processQueue();
    } else {
      this.logger.warn('队列正在处理中，跳过手动触发');
    }
  }
} 