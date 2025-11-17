import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject, forwardRef } from '@nestjs/common';
import { QueueManager } from '@/utils/queue-manager';
import { QueueJob } from '@/domain/queue';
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

@Injectable()
export class AutoReviewProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutoReviewProcessorService.name);
  private readonly productQueueName = 'product-review';
  private readonly fileQueueName = 'file-review';
  private processingInterval?: NodeJS.Timeout;
  private isProcessing = false;

  constructor(
    private readonly queueManager: QueueManager,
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
      // 处理产品审核队列
      while (true) {
        const job = await this.queueManager.getNextJob(this.productQueueName);
        if (!job) {
          break; // 没有待处理的任务
        }
        await this.processJob(job, this.productQueueName);
      }

      // 处理文件审核队列
      while (true) {
        const job = await this.queueManager.getNextJob(this.fileQueueName);
        if (!job) {
          break; // 没有待处理的任务
        }
        await this.processJob(job, this.fileQueueName);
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
    this.logger.log(`开始处理任务: ${job.id}, 类型: ${job.type}`);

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
      this.logger.log(`任务处理完成: ${job.id}`);
    } catch (error) {
      // 安全的错误日志记录，避免循环引用
      const errorInfo = {
        message: error.message,
        name: error.name,
        status: error.response?.status
      };
      this.logger.error(`任务处理失败: ${job.id}`, errorInfo);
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
        role: 'admin' // 系统自动审核使用管理员权限
      };

      // 如果审核不通过或需要人工审核，添加审核备注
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
        reason: reviewResult.reason,
        riskLevel: reviewResult.riskLevel
      });

      // 根据审核结果发送消息通知
      await this.sendReviewNotificationMessage(productData, newStatus, reviewResult);

      // 如果需要人工审核，发送通知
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
        throw updateError;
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
      // 执行AI文件审核
      const reviewResult: FileReviewResult = await this.fileReviewUtils.reviewFile(fileData);

      // 根据审核结果更新文件状态
      const newState = this.fileReviewUtils.getFileStateFromReview(reviewResult);
      
      // 准备审核备注
      let reviewNote = reviewResult.reason;
      if (!reviewResult.approved) {
        reviewNote += ` (风险等级: ${reviewResult.riskLevel})`;
        // 添加详细的分类得分信息
        const scores = Object.entries(reviewResult.categoryScores)
          .filter(([key, score]) => score > 0.1 && key !== 'neutral')
          .map(([key, score]) => `${key}: ${(score * 100).toFixed(1)}%`)
          .join(', ');
        if (scores) {
          reviewNote += `\n分类得分: ${scores}`;
        }
      }

      // 更新文件状态
      await this.fileDAO.updateFileState(fileData.docId, newState, reviewNote);

      // 记录审核结果
      this.logger.log(`文件 ${fileData.docId} 审核完成`, {
        docId: fileData.docId,
        approved: reviewResult.approved,
        flagged: reviewResult.flagged,
        state: newState,
        reason: reviewResult.reason,
        riskLevel: reviewResult.riskLevel
      });

      // 发送文件审核结果消息通知
      await this.sendFileReviewNotificationMessage(fileData, newState, reviewResult);

    } catch (error) {
      // 安全的错误日志记录，避免循环引用
      const errorInfo = {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText
      };
      this.logger.error(`文件审核失败: ${fileData.docId}`, errorInfo);
      
      // AI接口挂了，直接通过文件审核
      const reviewNote = `AI审核服务暂时不可用，文件已自动通过。错误信息: ${error.message}`;
      
      try {
        await this.fileDAO.updateFileState(fileData.docId, DocumentState.APPROVED, reviewNote);
        this.logger.log(`文件 ${fileData.docId} 已自动通过（AI服务不可用）`);
        
        // 通知管理员 AI 服务不可用
        await this.notifyAdminAIServiceUnavailable('file', fileData.docId, error.message);
      } catch (updateError) {
        const updateErrorInfo = {
          message: updateError.message,
          name: updateError.name
        };
        this.logger.error(`更新文件状态失败: ${fileData.docId}`, updateErrorInfo);
        throw updateError;
      }
      
      throw error;
    }
  }

  /**
   * 发送产品审核结果消息通知
   */
  private async sendReviewNotificationMessage(
    productData: ProductReviewData,
    status: ProductStatus,
    reviewResult: ReviewResult
  ): Promise<void> {
    try {
      const uid = productData.uid;
      if (!uid) {
        this.logger.warn(`产品 ${productData.pid} 没有关联用户ID，跳过消息通知`);
        return;
      }

      switch (status) {
        case ProductStatus.APPROVED:
          // 审核通过
          await this.messageService.sendProductApprovedMessage(
            uid,
            productData.pid,
            productData.productName
          );
          break;

        case ProductStatus.REJECTED:
          // 审核拒绝
          await this.messageService.sendProductRejectedMessage(
            uid,
            productData.pid,
            productData.productName,
            reviewResult.reason,
            reviewResult.suggestions
          );
          break;

        case ProductStatus.UNDER_REVIEW:
          // 待人工审核
          await this.messageService.sendProductPendingReviewMessage(
            uid,
            productData.pid,
            productData.productName,
            reviewResult.reason
          );
          break;

        default:
          this.logger.warn(`未处理的产品状态: ${status}`);
      }

      this.logger.log(`产品审核结果消息已发送: 用户 ${uid}, 产品 ${productData.pid}, 状态 ${status}`);
    } catch (error) {
      // 消息发送失败不应该影响审核流程
      this.logger.error(`发送产品审核消息失败: ${productData.pid}`, error);
    }
  }

  /**
   * 发送文件审核结果消息通知
   */
  private async sendFileReviewNotificationMessage(
    fileData: FileReviewData,
    state: DocumentState,
    reviewResult: FileReviewResult
  ): Promise<void> {
    try {
      const uid = fileData.uid;
      if (!uid) {
        this.logger.warn(`文件 ${fileData.docId} 没有关联用户ID，跳过消息通知`);
        return;
      }

      switch (state) {
        case DocumentState.APPROVED:
          // 审核通过
          await this.messageService.sendFileApprovedMessage(
            uid,
            fileData.docId,
            fileData.fileName
          );
          break;

        case DocumentState.REJECTED:
          // 审核拒绝
          await this.messageService.sendFileRejectedMessage(
            uid,
            fileData.docId,
            reviewResult.reason,
            fileData.fileName
          );
          break;

        case DocumentState.PENDING:
          // 待审核状态，通常不需要发消息
          this.logger.log(`文件 ${fileData.docId} 处于待审核状态，跳过消息通知`);
          break;

        default:
          this.logger.warn(`未处理的文件状态: ${state}`);
      }

      if (state === DocumentState.APPROVED || state === DocumentState.REJECTED) {
        this.logger.log(`文件审核结果消息已发送: 用户 ${uid}, 文件 ${fileData.docId}, 状态 ${state}`);
      }
    } catch (error) {
      // 消息发送失败不应该影响审核流程
      this.logger.error(`发送文件审核消息失败: ${fileData.docId}`, error);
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
      this.productQueueName,
      'product-review',
      productData,
      {
        priority,
        maxAttempts: 3,
      }
    );
  }

  /**
   * 添加文件审核任务到队列
   */
  async addFileReviewJob(fileData: FileReviewData, priority: number = 0): Promise<string> {
    return await this.queueManager.addJob(
      this.fileQueueName,
      'file-review',
      fileData,
      {
        priority,
        maxAttempts: 3,
      }
    );
  }

  /**
   * 获取产品队列统计信息
   */
  async getProductQueueStats() {
    const stats = await this.queueManager.getQueueStats(this.productQueueName);
    return {
      ...stats,
      queueName: this.productQueueName,
      isProcessing: this.isProcessing,
    };
  }

  /**
   * 获取文件队列统计信息
   */
  async getFileQueueStats() {
    const stats = await this.queueManager.getQueueStats(this.fileQueueName);
    return {
      ...stats,
      queueName: this.fileQueueName,
      isProcessing: this.isProcessing,
    };
  }

  /**
   * 获取所有队列统计信息
   */
  async getAllQueueStats() {
    const [productStats, fileStats] = await Promise.all([
      this.getProductQueueStats(),
      this.getFileQueueStats()
    ]);
    return {
      productQueue: productStats,
      fileQueue: fileStats,
      isProcessing: this.isProcessing,
    };
  }

  /**
   * 清理旧任务
   */
  async cleanOldJobs(): Promise<void> {
    await Promise.all([
      this.queueManager.cleanOldJobs(this.productQueueName, 500),
      this.queueManager.cleanOldJobs(this.fileQueueName, 500)
    ]);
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

  /**
   * 获取队列统计信息（为监控接口提供）
   */
  async getQueueStats() {
    return await this.getAllQueueStats();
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