import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject, forwardRef } from '@nestjs/common';
import { ConcurrentQueueManager } from '@/utils/concurrent-queue-manager';
import { QueueJob, QueueConcurrencyConfig } from '@/domain/queue';
import { AutoReviewUtils } from '@/utils/auto-review.utils';
import { ProductReviewData, ReviewResult } from '@/domain/review';
import { FileReviewUtils } from '@/utils/file-review.utils';
import { FileReviewData, FileReviewResult } from '@/domain/file-review';
import { ProductDAO } from '@/db/service/product-dao';
import { FileDAO } from '@/db/service/file-dao';
import { ProductStatus } from '@/domain/product/product.types';
import { UpdateProductStatusRequest } from '@/domain/product/product-dao-request.types';
import { DocumentState } from '@/domain/document';
import { MessageService } from '@/service/message.service';
import { RoleDAO } from '@/db/service/role-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { MessageType, MessagePriority } from '@/domain/message';

/**
 * 并发审核处理器服务
 * 支持多线程并发处理产品审核和图片审核
 */
@Injectable()
export class ConcurrentReviewService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ConcurrentReviewService.name);
  private readonly productQueueName = 'product-review';
  private readonly fileQueueName = 'file-review';
  private processingInterval?: NodeJS.Timeout;
  private cleanupInterval?: NodeJS.Timeout;
  private isProcessing = false;

  // 并发配置
  private readonly config: QueueConcurrencyConfig = {
    maxConcurrency: 5, // 最大并发数：同时处理5个任务
    enableWorkerThreads: false, // 暂时不启用 Worker Threads（可选功能）
    workerPoolSize: 3,
    taskTimeout: 300000, // 5分钟超时
    pollInterval: 3000, // 3秒轮询一次
  };

  constructor(
    private readonly queueManager: ConcurrentQueueManager,
    private readonly autoReviewUtils: AutoReviewUtils,
    private readonly fileReviewUtils: FileReviewUtils,
    @Inject(forwardRef(() => ProductDAO))
    private readonly productDAO: ProductDAO,
    @Inject(forwardRef(() => FileDAO))
    private readonly fileDAO: FileDAO,
    @Inject(forwardRef(() => MessageService))
    private readonly messageService: MessageService,
    private readonly roleDAO: RoleDAO,
    private readonly userRoleDAO: UserRoleDAO,
  ) {}

  async onModuleInit() {
    this.logger.log('并发审核处理器服务启动');
    this.logger.log(`并发配置: 最大并发数=${this.config.maxConcurrency}, 轮询间隔=${this.config.pollInterval}ms`);
    this.startProcessing();
    this.startCleanup();
  }

  async onModuleDestroy() {
    this.logger.log('并发审核处理器服务停止');
    this.stopProcessing();
  }

  /**
   * 添加产品审核任务
   */
  async addProductReviewJob(data: ProductReviewData, priority: number = 0): Promise<string> {
    return this.queueManager.addJob(
      this.productQueueName,
      'product-review',
      data,
      { priority }
    );
  }

  /**
   * 添加文件审核任务
   */
  async addFileReviewJob(data: FileReviewData, priority: number = 0): Promise<string> {
    return this.queueManager.addJob(
      this.fileQueueName,
      'file-review',
      data,
      { priority }
    );
  }

  /**
   * 获取队列统计信息
   */
  async getStats() {
    const [productStats, fileStats] = await Promise.all([
      this.queueManager.getQueueStats(this.productQueueName),
      this.queueManager.getQueueStats(this.fileQueueName),
    ]);

    const metrics = this.queueManager.getMetrics();

    return {
      productQueue: productStats,
      fileQueue: fileStats,
      performanceMetrics: metrics,
      config: this.config,
    };
  }

  /**
   * 开始处理队列
   */
  private startProcessing(): void {
    // 定期检查队列并处理任务
    this.processingInterval = setInterval(async () => {
      if (!this.isProcessing) {
        await this.processQueues();
      }
    }, this.config.pollInterval);

    this.logger.log(`队列处理器已启动，每${this.config.pollInterval}ms检查一次队列`);
  }

  /**
   * 开始清理任务
   */
  private startCleanup(): void {
    // 每分钟清理一次超时任务
    this.cleanupInterval = setInterval(async () => {
      await this.cleanupTimeoutTasks();
      await this.cleanupOldJobs();
    }, 60000);
  }

  /**
   * 停止处理队列
   */
  private stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = undefined;
    }
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }
  }

  /**
   * 并发处理队列中的任务
   */
  private async processQueues(): Promise<void> {
    this.isProcessing = true;

    try {
      // 计算可用并发槽位
      const activeTaskCount = this.queueManager.getActiveTaskCount();
      const availableSlots = this.config.maxConcurrency - activeTaskCount;

      if (availableSlots <= 0) {
        this.logger.debug(`已达到最大并发数 ${this.config.maxConcurrency}，等待任务完成`);
        return;
      }

      // 分配并发槽位：优先处理产品审核，剩余处理文件审核
      const productSlots = Math.ceil(availableSlots * 0.6); // 60% 用于产品审核
      const fileSlots = availableSlots - productSlots; // 40% 用于文件审核

      const tasks: Promise<void>[] = [];

      // 并发处理产品审核任务
      if (productSlots > 0) {
        const productJobs = await this.queueManager.getNextJobs(this.productQueueName, productSlots);
        for (const job of productJobs) {
          tasks.push(this.processJob(job, this.productQueueName));
        }
      }

      // 并发处理文件审核任务
      if (fileSlots > 0) {
        const fileJobs = await this.queueManager.getNextJobs(this.fileQueueName, fileSlots);
        for (const job of fileJobs) {
          tasks.push(this.processJob(job, this.fileQueueName));
        }
      }

      if (tasks.length > 0) {
        this.logger.log(`开始并发处理 ${tasks.length} 个任务 (产品:${productSlots}, 文件:${fileSlots})`);
        // 并发执行所有任务，但不等待它们完成
        // 使用 Promise.allSettled 确保即使某些任务失败，其他任务也能继续
        await Promise.allSettled(tasks);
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
  private async processJob(job: QueueJob, queueName: string): Promise<void> {
    this.logger.log(`[并发] 开始处理任务: ${job.id}, 类型: ${job.type}`);
    const startTime = Date.now();

    try {
      switch (job.type) {
        case 'product-review':
          await this.processProductReview(job);
          break;
        case 'file-review':
          await this.processFileReview(job);
          break;
        default:
          this.logger.warn(`未知的任务类型: ${job.type}`);
          await this.queueManager.failJob(queueName, job.id, '未知的任务类型');
          return;
      }

      await this.queueManager.completeJob(queueName, job.id);
      const duration = Date.now() - startTime;
      this.logger.log(`[并发] 任务处理完成: ${job.id}, 耗时: ${duration}ms`);
    } catch (error) {
      const errorInfo = {
        message: error.message,
        name: error.name,
        status: error.response?.status
      };
      this.logger.error(`[并发] 任务处理失败: ${job.id}`, errorInfo);
      await this.queueManager.failJob(queueName, job.id, error.message);
    }
  }

  /**
   * 处理产品审核任务
   */
  private async processProductReview(job: QueueJob): Promise<void> {
    const productData = job.data as ProductReviewData;
    
    this.logger.log(`开始审核产品: ${productData.pid}`);

    try {
      // 执行自动审核
      const reviewResult: ReviewResult = await this.autoReviewUtils.reviewProduct(productData);

      // 根据审核结果更新产品状态
      const newStatus = this.autoReviewUtils.getProductStatusFromReview(reviewResult);
      
      // 更新产品状态
      const updateData: UpdateProductStatusRequest = {
        pid: productData.pid,
        status: newStatus,
        role: 'admin'
      };

      if (!reviewResult.approved || newStatus === ProductStatus.UNDER_REVIEW) {
        updateData.reviewNote = reviewResult.reason;
        if (reviewResult.suggestions && reviewResult.suggestions.length > 0) {
          updateData.reviewNote += `\n改进建议: ${reviewResult.suggestions.join('; ')}`;
        }
      } else {
        updateData.reviewNote = undefined;
      }

      await this.productDAO.updateProductStatus(updateData);
      
      this.logger.log(`产品 ${productData.pid} 审核完成`, {
        pid: productData.pid,
        score: reviewResult.score,
        approved: reviewResult.approved,
        status: newStatus,
        riskLevel: reviewResult.riskLevel
      });

      // 发送审核结果通知
      await this.sendReviewNotificationMessage(productData, newStatus, reviewResult);

      if (newStatus === ProductStatus.UNDER_REVIEW) {
        await this.notifyManualReview(productData, reviewResult);
      }

    } catch (error) {
      this.logger.error(`产品审核失败: ${productData.pid}`, error);
      
      // AI接口挂了，设置产品状态为需要人工审核
      const updateData: UpdateProductStatusRequest = {
        pid: productData.pid,
        status: ProductStatus.UNDER_REVIEW,
        reviewNote: `AI审核服务暂时不可用，需要人工审核。错误信息: ${error.message}`,
        role: 'admin'
      };
      
      try {
        await this.productDAO.updateProductStatus(updateData);
        this.logger.log(`产品 ${productData.pid} 已设置为需要人工审核（AI服务不可用）`);
        
        // 通知管理员 AI 服务不可用
        await this.notifyAdminAIServiceUnavailable('product', productData.pid, error.message);
      } catch (updateError) {
        this.logger.error(`更新产品状态失败: ${productData.pid}`, updateError);
      }
      
      throw error;
    }
  }

  /**
   * 处理文件审核任务
   */
  private async processFileReview(job: QueueJob): Promise<void> {
    const fileData = job.data as FileReviewData;
    
    this.logger.log(`开始审核文件: ${fileData.docId}`);

    try {
      const reviewResult: FileReviewResult = await this.fileReviewUtils.reviewFile(fileData);
      const newState = this.fileReviewUtils.getFileStateFromReview(reviewResult);
      
      let reviewNote = reviewResult.reason;
      if (!reviewResult.approved) {
        reviewNote += ` (风险等级: ${reviewResult.riskLevel})`;
        const scores = Object.entries(reviewResult.categoryScores)
          .filter(([key, score]) => score > 0.1 && key !== 'neutral')
          .map(([key, score]) => `${key}: ${(score * 100).toFixed(1)}%`)
          .join(', ');
        if (scores) {
          reviewNote += `\n分类得分: ${scores}`;
        }
      }

      await this.fileDAO.updateFileState(fileData.docId, newState, reviewNote);

      this.logger.log(`文件 ${fileData.docId} 审核完成`, {
        docId: fileData.docId,
        approved: reviewResult.approved,
        state: newState,
        riskLevel: reviewResult.riskLevel
      });

      await this.sendFileReviewNotificationMessage(fileData, newState, reviewResult);

    } catch (error) {
      this.logger.error(`文件审核失败: ${fileData.docId}`, error);

      // AI接口挂了，直接通过文件审核
      const reviewNote = `AI审核服务暂时不可用，文件已自动通过。错误信息: ${error.message}`;
      
      try {
        await this.fileDAO.updateFileState(fileData.docId, DocumentState.APPROVED, reviewNote);
        this.logger.log(`文件 ${fileData.docId} 已自动通过（AI服务不可用）`);
        
        // 通知管理员 AI 服务不可用
        await this.notifyAdminAIServiceUnavailable('file', fileData.docId, error.message);
      } catch (updateError) {
        this.logger.error(`更新文件状态失败: ${fileData.docId}`, updateError);
      }
      
      throw error;
    }
  }

  /**
   * 发送产品审核结果消息通知
   */
  private async sendReviewNotificationMessage(
    productData: ProductReviewData,
    newStatus: ProductStatus,
    reviewResult: ReviewResult
  ): Promise<void> {
    try {
      let messageContent = '';
      if (newStatus === ProductStatus.APPROVED) {
        messageContent = `您的产品 "${productData.productName}" 已通过审核，现已上线！`;
      } else if (newStatus === ProductStatus.REJECTED) {
        messageContent = `您的产品 "${productData.productName}" 未通过审核。原因：${reviewResult.reason}`;
      } else if (newStatus === ProductStatus.UNDER_REVIEW) {
        messageContent = `您的产品 "${productData.productName}" 需要人工审核，我们会尽快处理。`;
      }

      if (messageContent && productData.uid) {
        await this.messageService.createMessage({
          uid: productData.uid,
          type: MessageType.SYSTEM,
          title: '产品审核结果',
          content: messageContent,
          priority: MessagePriority.NORMAL,
        });
      }
    } catch (error) {
      this.logger.error('发送审核通知消息失败', error);
    }
  }

  /**
   * 发送文件审核结果消息通知
   */
  private async sendFileReviewNotificationMessage(
    fileData: FileReviewData,
    newState: DocumentState,
    reviewResult: FileReviewResult
  ): Promise<void> {
    try {
      let messageContent = '';
      if (newState === DocumentState.APPROVED) {
        messageContent = `您上传的文件 "${fileData.fileName}" 已通过审核。`;
      } else if (newState === DocumentState.REJECTED) {
        messageContent = `您上传的文件 "${fileData.fileName}" 未通过审核。原因：${reviewResult.reason}`;
      }

      if (messageContent && fileData.uid) {
        await this.messageService.createMessage({
          uid: fileData.uid,
          type: MessageType.SYSTEM,
          title: '文件审核结果',
          content: messageContent,
          priority: MessagePriority.NORMAL,
        });
      }
    } catch (error) {
      this.logger.error('发送文件审核通知消息失败', error);
    }
  }

  /**
   * 通知需要人工审核
   */
  private async notifyManualReview(
    productData: ProductReviewData,
    reviewResult: ReviewResult
  ): Promise<void> {
    this.logger.warn(`产品需要人工审核: ${productData.pid}`, {
      pid: productData.pid,
      score: reviewResult.score,
      riskLevel: reviewResult.riskLevel,
      reason: reviewResult.reason
    });
  }

  /**
   * 清理超时任务
   */
  private async cleanupTimeoutTasks(): Promise<void> {
    try {
      await Promise.all([
        this.queueManager.cleanTimeoutJobs(this.productQueueName, this.config.taskTimeout),
        this.queueManager.cleanTimeoutJobs(this.fileQueueName, this.config.taskTimeout),
      ]);
    } catch (error) {
      this.logger.error('清理超时任务失败', error);
    }
  }

  /**
   * 清理旧任务
   */
  private async cleanupOldJobs(): Promise<void> {
    try {
      await Promise.all([
        this.queueManager.cleanOldJobs(this.productQueueName, 1000),
        this.queueManager.cleanOldJobs(this.fileQueueName, 1000),
      ]);
    } catch (error) {
      this.logger.error('清理旧任务失败', error);
    }
  }

  /**
   * 获取所有管理员用户ID
   */
  private async getAdminUserIds(): Promise<string[]> {
    try {
      const adminRoleCodes = ['SUPER_ADMIN', 'ADMIN'];
      const adminUserIds: string[] = [];

      for (const roleCode of adminRoleCodes) {
        const role = await this.roleDAO.findByRoleCode(roleCode);
        if (role) {
          const roleUsers = await this.userRoleDAO.getRoleUsers(role.id);
          roleUsers.forEach(userRole => {
            if (userRole.userId && typeof userRole.userId !== 'string' && userRole.userId._id) {
              const uid = userRole.userId._id.toString();
              if (!adminUserIds.includes(uid)) {
                adminUserIds.push(uid);
              }
            }
          });
        }
      }

      this.logger.debug(`找到 ${adminUserIds.length} 个管理员用户`);
      return adminUserIds;
    } catch (error) {
      this.logger.error('获取管理员用户失败', error);
      return [];
    }
  }

  /**
   * 通知管理员 AI 审核服务不可用
   */
  private async notifyAdminAIServiceUnavailable(
    reviewType: 'product' | 'file',
    itemId: string,
    errorMessage: string
  ): Promise<void> {
    try {
      const adminUserIds = await this.getAdminUserIds();
      
      if (adminUserIds.length === 0) {
        this.logger.warn('未找到管理员用户，无法发送 AI 服务不可用通知');
        return;
      }

      const typeText = reviewType === 'product' ? '产品' : '文件';
      const actionText = reviewType === 'product' ? '需要人工审核' : '已自动通过';
      
      const messages = adminUserIds.map(uid => ({
        uid,
        type: MessageType.SYSTEM,
        priority: MessagePriority.URGENT,
        title: 'AI审核服务不可用',
        content: `AI审核服务暂时不可用，${typeText} ${itemId} ${actionText}。\n错误信息: ${errorMessage}`,
        relatedId: itemId,
        relatedType: reviewType,
        metadata: {
          errorMessage,
          reviewType,
          itemId,
          action: reviewType === 'product' ? 'manual_review' : 'auto_approved',
          timestamp: new Date().toISOString()
        }
      }));

      await this.messageService.createMessages(messages);
      this.logger.log(`已向 ${adminUserIds.length} 个管理员发送 AI 服务不可用通知`);
    } catch (error) {
      this.logger.error('发送 AI 服务不可用通知失败', error);
    }
  }
}

