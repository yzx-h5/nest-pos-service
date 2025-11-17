import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import { MessageDAO } from '@/db/service/message-dao';
import { RedisService } from './redis.service';
import {
  MessageModel,
  MessageType,
  MessageStatus,
  MessagePriority,
  CreateMessageDto,
  MessageQueryDto,
  MessageStats,
} from '@/domain/message';
import { ProductStatus } from '@/domain/product';
import { UserModel } from '@/domain/user';

// 扩展 Request 类型，包含 user 属性
export interface AuthenticatedRequest extends Request {
  user: UserModel & { _id: string | { toString(): string } };
}

@Injectable()
export class MessageService {
  private readonly logger = new Logger(MessageService.name);
  private readonly UNREAD_COUNT_CACHE_PREFIX = 'msg:unread:';
  private readonly UNREAD_COUNT_CACHE_TTL = 60; // 60秒缓存

  constructor(
    private readonly messageDAO: MessageDAO,
    private readonly redisService: RedisService,
  ) {}

  /**
   * 创建消息
   */
  async createMessage(dto: CreateMessageDto): Promise<MessageModel> {
    const result = await this.messageDAO.createMessage(dto);
    await this.clearUnreadCountCache(dto.uid);
    return result;
  }

  /**
   * 批量创建消息
   */
  async createMessages(dtos: CreateMessageDto[]): Promise<MessageModel[]> {
    const result = await this.messageDAO.createMessages(dtos);
    const uniqueUids = [...new Set(dtos.map(dto => dto.uid))];
    await Promise.all(uniqueUids.map(uid => this.clearUnreadCountCache(uid)));
    return result;
  }

  /**
   * 查询消息列表
   */
  async queryMessages(req: AuthenticatedRequest, queryDto: Omit<MessageQueryDto, 'uid'>): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: MessageModel[];
  }> {
    const uid = req.user._id.toString();
    return this.messageDAO.queryMessages({ ...queryDto, uid });
  }

  /**
   * 获取消息详情
   */
  async getMessageById(messageId: string): Promise<MessageModel> {
    const message = await this.messageDAO.getMessageById(messageId);
    if (!message) {
      throw new NotFoundException(`消息不存在: ${messageId}`);
    }
    return message;
  }

  /**
   * 标记消息为已读
   */
  async markAsRead(messageId: string): Promise<MessageModel> {
    const message = await this.getMessageById(messageId);
    if (message.status === MessageStatus.READ) {
      this.logger.log(`消息已经是已读状态: ${messageId}`);
      return message;
    }
    const result = await this.messageDAO.markAsRead(messageId);
    // 清除该用户的未读消息数缓存
    await this.clearUnreadCountCache(message.uid.toString());
    return result;
  }

  /**
   * 批量标记消息为已读
   */
  async markMultipleAsRead(messageIds: string[]): Promise<number> {
    return this.messageDAO.markMultipleAsRead(messageIds);
  }

  /**
   * 标记所有消息为已读
   */
  async markAllAsRead(req: AuthenticatedRequest): Promise<{ modifiedCount: number }> {
    const uid = req.user._id.toString();
    const count = await this.messageDAO.markAllAsRead(uid);
    // 清除该用户的未读消息数缓存
    await this.clearUnreadCountCache(uid);
    return { modifiedCount: count };
  }

  /**
   * 删除消息
   */
  async deleteMessage(messageId: string): Promise<MessageModel> {
    const message = await this.getMessageById(messageId);
    const result = await this.messageDAO.deleteMessage(messageId);
    // 清除该用户的未读消息数缓存
    await this.clearUnreadCountCache(message.uid.toString());
    return result;
  }

  /**
   * 批量删除消息
   */
  async deleteMultipleMessages(messageIds: string[]): Promise<number> {
    return this.messageDAO.deleteMultipleMessages(messageIds);
  }

  /**
   * 获取消息统计
   */
  async getMessageStats(req: AuthenticatedRequest): Promise<MessageStats> {
    const uid = req.user._id.toString();
    return this.messageDAO.getMessageStats(uid);
  }

  /**
   * 获取未读消息数量（带 Redis 缓存）
   */
  async getUnreadCount(req: AuthenticatedRequest): Promise<{ unreadCount: number }> {
    const uid = req.user._id.toString();
    const cacheKey = `${this.UNREAD_COUNT_CACHE_PREFIX}${uid}`;

    try {
      // 1. 先尝试从 Redis 获取缓存
      const cachedCount = await this.redisService.get(cacheKey);
      if (cachedCount !== null) {
        this.logger.debug(`从缓存获取未读消息数: uid=${uid}, count=${cachedCount}`);
        return { unreadCount: parseInt(cachedCount, 10) };
      }

      // 2. 缓存未命中，查询数据库
      const stats = await this.messageDAO.getMessageStats(uid);
      const unreadCount = stats.unreadCount;

      // 3. 将结果写入 Redis 缓存
      await this.redisService.set(
        cacheKey,
        unreadCount.toString(),
        this.UNREAD_COUNT_CACHE_TTL
      );

      this.logger.debug(`从数据库查询未读消息数并缓存: uid=${uid}, count=${unreadCount}`);
      return { unreadCount };
    } catch (error) {
      // Redis 异常时降级到直接查询数据库
      this.logger.warn(`Redis获取未读消息数失败，降级查询数据库: ${error.message}`);
      const stats = await this.messageDAO.getMessageStats(uid);
      return { unreadCount: stats.unreadCount };
    }
  }

  /**
   * 清除用户的未读消息数缓存
   */
  private async clearUnreadCountCache(uid: string): Promise<void> {
    try {
      const cacheKey = `${this.UNREAD_COUNT_CACHE_PREFIX}${uid}`;
      await this.redisService.del(cacheKey);
      this.logger.debug(`清除未读消息数缓存: uid=${uid}`);
    } catch (error) {
      this.logger.warn(`清除未读消息数缓存失败: ${error.message}`);
    }
  }

  /**
   * 获取关联业务的消息
   */
  async getMessagesByRelatedId(
    req: AuthenticatedRequest,
    relatedId: string,
    relatedType: string,
  ): Promise<MessageModel[]> {
    const uid = req.user._id.toString();
    return this.messageDAO.getMessagesByRelatedId(uid, relatedId, relatedType);
  }

  /**
   * 发送产品审核通过消息
   */
  async sendProductApprovedMessage(
    uid: string,
    productId: string,
    productName: string,
  ): Promise<MessageModel> {
    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.REVIEW_APPROVED,
      priority: MessagePriority.NORMAL,
      title: '产品审核通过',
      content: `恭喜！您的产品"${productName}"已通过审核，现在可以正常展示了。`,
      relatedId: productId,
      relatedType: 'product',
      metadata: {
        productName,
        productId,
        status: ProductStatus.APPROVED,
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`产品审核通过消息已发送: 用户 ${uid}, 产品 ${productId}`);
    return message;
  }

  /**
   * 发送产品审核拒绝消息
   */
  async sendProductRejectedMessage(
    uid: string,
    productId: string,
    productName: string,
    reason: string,
    suggestions?: string[],
  ): Promise<MessageModel> {
    let content = `很抱歉，您的产品"${productName}"未通过审核。\n\n拒绝原因：${reason}`;
    
    if (suggestions && suggestions.length > 0) {
      content += `\n\n改进建议：\n${suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
    }

    content += '\n\n请根据反馈修改后重新提交。';

    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.REVIEW_REJECTED,
      priority: MessagePriority.HIGH,
      title: '产品审核未通过',
      content,
      relatedId: productId,
      relatedType: 'product',
      metadata: {
        productName,
        productId,
        reason,
        suggestions,
        status: ProductStatus.REJECTED,
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`产品审核拒绝消息已发送: 用户 ${uid}, 产品 ${productId}`);
    return message;
  }

  /**
   * 发送产品待人工审核消息
   */
  async sendProductPendingReviewMessage(
    uid: string,
    productId: string,
    productName: string,
    reason: string,
  ): Promise<MessageModel> {
    const content = `您的产品"${productName}"需要人工审核。\n\n原因：${reason}\n\n我们会尽快完成审核，请耐心等待。`;

    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.REVIEW_PENDING,
      priority: MessagePriority.NORMAL,
      title: '产品待人工审核',
      content,
      relatedId: productId,
      relatedType: 'product',
      metadata: {
        productName,
        productId,
        reason,
        status: ProductStatus.UNDER_REVIEW,
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`产品待审核消息已发送: 用户 ${uid}, 产品 ${productId}`);
    return message;
  }

  /**
   * 发送系统通知消息
   */
  async sendSystemNotification(
    uid: string,
    title: string,
    content: string,
    priority: MessagePriority = MessagePriority.NORMAL,
    metadata?: Record<string, unknown>,
  ): Promise<MessageModel> {
    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.SYSTEM,
      priority,
      title,
      content,
      metadata,
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`系统通知已发送: 用户 ${uid}`);
    return message;
  }

  /**
   * 批量发送系统通知
   */
  async sendSystemNotificationToMultipleUsers(
    uids: string[],
    title: string,
    content: string,
    priority: MessagePriority = MessagePriority.NORMAL,
    metadata?: Record<string, unknown>,
  ): Promise<MessageModel[]> {
    const messageDtos: CreateMessageDto[] = uids.map((uid) => ({
      uid,
      type: MessageType.SYSTEM,
      priority,
      title,
      content,
      metadata,
    }));

    const messages = await this.createMessages(messageDtos);
    this.logger.log(`批量系统通知已发送: ${uids.length} 个用户`);
    return messages;
  }

  /**
   * 清理过期消息（定时任务调用）
   */
  async cleanupExpiredMessages(): Promise<number> {
    this.logger.log('开始清理过期消息...');
    const deletedCount = await this.messageDAO.cleanupExpiredMessages();
    this.logger.log(`过期消息清理完成: 删除 ${deletedCount} 条`);
    return deletedCount;
  }

  /**
   * 发送文件审核通过消息
   */
  async sendFileApprovedMessage(
    uid: string,
    fileId: string,
    fileName?: string,
  ): Promise<MessageModel> {
    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.REVIEW_APPROVED,
      priority: MessagePriority.NORMAL,
      title: '文件审核通过',
      content: `您上传的${fileName ? `文件"${fileName}"` : '文件'}已通过审核。`,
      relatedId: fileId,
      relatedType: 'file',
      metadata: {
        fileId,
        fileName,
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`文件审核通过消息已发送: 用户 ${uid}, 文件 ${fileId}`);
    return message;
  }

  /**
   * 发送文件审核拒绝消息
   */
  async sendFileRejectedMessage(
    uid: string,
    fileId: string,
    reason: string,
    fileName?: string,
  ): Promise<MessageModel> {
    const content = `很抱歉，您上传的${fileName ? `文件"${fileName}"` : '文件'}未通过审核。\n\n拒绝原因：${reason}\n\n请重新上传符合规范的文件。`;

    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.REVIEW_REJECTED,
      priority: MessagePriority.HIGH,
      title: '文件审核未通过',
      content,
      relatedId: fileId,
      relatedType: 'file',
      metadata: {
        fileId,
        fileName,
        reason,
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`文件审核拒绝消息已发送: 用户 ${uid}, 文件 ${fileId}`);
    return message;
  }

  /**
   * 发送密码修改成功消息
   */
  async sendPasswordChangedMessage(
    uid: string,
    changeTime?: Date,
  ): Promise<MessageModel> {
    const time = changeTime || new Date();
    const timeStr = time.toLocaleString('zh-CN', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit', 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const content = `您的账户密码已于 ${timeStr} 成功修改。\n\n如果这不是您本人的操作，请立即联系客服或重置密码以保护账户安全。`;

    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.SYSTEM,
      priority: MessagePriority.HIGH,
      title: '密码修改成功',
      content,
      metadata: {
        changeTime: time,
        action: 'password_changed',
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`密码修改消息已发送: 用户 ${uid}`);
    return message;
  }

  /**
   * 发送账户安全提醒消息
   */
  async sendSecurityAlertMessage(
    uid: string,
    alertType: string,
    content: string,
  ): Promise<MessageModel> {
    const messageDto: CreateMessageDto = {
      uid,
      type: MessageType.SYSTEM,
      priority: MessagePriority.URGENT,
      title: '账户安全提醒',
      content,
      metadata: {
        alertType,
        timestamp: new Date(),
      },
    };

    const message = await this.createMessage(messageDto);
    this.logger.log(`安全提醒消息已发送: 用户 ${uid}, 类型 ${alertType}`);
    return message;
  }
}

