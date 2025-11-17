import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, FilterQuery } from 'mongoose';
import {
  MessageModel,
  MessageType,
  MessageStatus,
  MessagePriority,
  CreateMessageDto,
  MessageQueryDto,
  MessageStats,
  QueryMessageResponse,
  AggregateCountItem,
  UpdateResult,
  DeleteResult,
} from '@/domain/message';
import { execDAOCommand } from '@/utils/mongo-utils';

@Injectable()
export class MessageDAO {
  private readonly logger = new Logger(MessageDAO.name);

  constructor(
    @InjectModel('Message')
    private readonly messageModel: Model<MessageModel>,
  ) {}

  /**
   * 创建消息
   */
  async createMessage(dto: CreateMessageDto): Promise<MessageModel> {
    const session = await this.messageModel.startSession();
    let result: MessageModel;

    await execDAOCommand(
      async () => {
        const messageData = {
          uid: new Types.ObjectId(dto.uid),
          type: dto.type,
          status: MessageStatus.UNREAD,
          priority: dto.priority || MessagePriority.NORMAL,
          title: dto.title,
          content: dto.content,
          relatedId: dto.relatedId,
          relatedType: dto.relatedType,
          metadata: dto.metadata,
          createdTime: new Date(),
          updateTime: new Date(),
          expiresAt: dto.expiresAt,
        };

        const created = await this.messageModel.create([messageData], { session });
        result = created[0] as unknown as MessageModel;
      },
      '创建消息失败',
      this.messageModel,
    );

    this.logger.log(`消息创建成功: ${result._id}, 用户: ${dto.uid}`);
    return result;
  }

  /**
   * 批量创建消息
   */
  async createMessages(dtos: CreateMessageDto[]): Promise<MessageModel[]> {
    const session = await this.messageModel.startSession();
    let results: MessageModel[];

    await execDAOCommand(
      async () => {
        const messagesData = dtos.map((dto) => ({
          uid: new Types.ObjectId(dto.uid),
          type: dto.type,
          status: MessageStatus.UNREAD,
          priority: dto.priority || MessagePriority.NORMAL,
          title: dto.title,
          content: dto.content,
          relatedId: dto.relatedId,
          relatedType: dto.relatedType,
          metadata: dto.metadata,
          createdTime: new Date(),
          updateTime: new Date(),
          expiresAt: dto.expiresAt,
        }));

        results = (await this.messageModel.create(messagesData, { session })) as unknown as MessageModel[];
      },
      '批量创建消息失败',
      this.messageModel,
    );

    this.logger.log(`批量创建消息成功: ${results.length} 条`);
    return results;
  }

  /**
   * 查询消息列表（分页）
   */
  async queryMessages(queryDto: MessageQueryDto): Promise<QueryMessageResponse> {
    const {
      uid,
      type,
      status,
      priority,
      page = 1,
      pageSize = 20,
      startDate,
      endDate,
    } = queryDto;

    const filter: FilterQuery<MessageModel> = {
      uid: new Types.ObjectId(uid),
    };

    // 默认排除已删除的消息，除非明确查询已删除状态
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $ne: MessageStatus.DELETED };
    }

    if (type) {
      filter.type = type;
    }

    if (priority) {
      filter.priority = priority;
    }

    if (startDate || endDate) {
      filter.createdTime = {};
      if (startDate) {
        filter.createdTime.$gte = startDate;
      }
      if (endDate) {
        filter.createdTime.$lte = endDate;
      }
    }

    const skip = (page - 1) * pageSize;

    const [total, records] = await Promise.all([
      this.messageModel.countDocuments(filter).exec(),
      this.messageModel
        .find(filter)
        .sort({ createdTime: -1 })
        .skip(skip)
        .limit(pageSize)
        .exec(),
    ]);

    return {
      total,
      page,
      pageSize,
      records,
    } as unknown as QueryMessageResponse;
  }

  /**
   * 根据ID获取消息
   */
  async getMessageById(messageId: string): Promise<MessageModel | null> {
    return this.messageModel.findById(messageId).exec() as unknown as MessageModel | null;
  }

  /**
   * 标记消息为已读
   */
  async markAsRead(messageId: string): Promise<MessageModel | null> {
    const session = await this.messageModel.startSession();
    let result: MessageModel | null;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .findByIdAndUpdate(
            messageId,
            {
              status: MessageStatus.READ,
              readTime: new Date(),
              updateTime: new Date(),
            },
            { new: true, session },
          )
          .exec()) as unknown as MessageModel | null;
      },
      '标记消息为已读失败',
      this.messageModel,
    );

    this.logger.log(`消息已标记为已读: ${messageId}`);
    return result;
  }

  /**
   * 批量标记消息为已读
   */
  async markMultipleAsRead(messageIds: string[]): Promise<number> {
    const session = await this.messageModel.startSession();
    let result: UpdateResult;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .updateMany(
            { _id: { $in: messageIds } },
            {
              status: MessageStatus.READ,
              readTime: new Date(),
              updateTime: new Date(),
            },
            { session },
          )
          .exec()) as UpdateResult;
      },
      '批量标记消息为已读失败',
      this.messageModel,
    );

    this.logger.log(`批量标记消息为已读: ${result.modifiedCount} 条`);
    return result.modifiedCount;
  }

  /**
   * 标记用户所有未读消息为已读
   */
  async markAllAsRead(uid: string): Promise<number> {
    const session = await this.messageModel.startSession();
    let result: UpdateResult;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .updateMany(
            {
              uid: new Types.ObjectId(uid),
              status: MessageStatus.UNREAD,
            },
            {
              status: MessageStatus.READ,
              readTime: new Date(),
              updateTime: new Date(),
            },
            { session },
          )
          .exec()) as UpdateResult;
      },
      '标记所有消息为已读失败',
      this.messageModel,
    );

    this.logger.log(`用户 ${uid} 的所有消息已标记为已读: ${result.modifiedCount} 条`);
    return result.modifiedCount;
  }

  /**
   * 删除消息（软删除）
   */
  async deleteMessage(messageId: string): Promise<MessageModel | null> {
    const session = await this.messageModel.startSession();
    let result: MessageModel | null;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .findByIdAndUpdate(
            messageId,
            {
              status: MessageStatus.DELETED,
              updateTime: new Date(),
            },
            { new: true, session },
          )
          .exec()) as unknown as MessageModel | null;
      },
      '删除消息失败',
      this.messageModel,
    );

    this.logger.log(`消息已删除: ${messageId}`);
    return result;
  }

  /**
   * 批量删除消息
   */
  async deleteMultipleMessages(messageIds: string[]): Promise<number> {
    const session = await this.messageModel.startSession();
    let result: UpdateResult;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .updateMany(
            { _id: { $in: messageIds } },
            {
              status: MessageStatus.DELETED,
              updateTime: new Date(),
            },
            { session },
          )
          .exec()) as UpdateResult;
      },
      '批量删除消息失败',
      this.messageModel,
    );

    this.logger.log(`批量删除消息: ${result.modifiedCount} 条`);
    return result.modifiedCount;
  }

  /**
   * 物理删除消息
   */
  async permanentlyDeleteMessage(messageId: string): Promise<void> {
    const session = await this.messageModel.startSession();

    await execDAOCommand(
      async () => {
        await this.messageModel
          .findByIdAndDelete(messageId)
          .session(session)
          .exec();
      },
      '物理删除消息失败',
      this.messageModel,
    );

    this.logger.log(`消息已物理删除: ${messageId}`);
  }

  /**
   * 获取消息统计信息
   */
  async getMessageStats(uid: string): Promise<MessageStats> {
    const uidObject = new Types.ObjectId(uid);

    const [unreadCount, totalCount, byType, byPriority] = await Promise.all([
      // 未读消息数
      this.messageModel
        .countDocuments({
          uid: uidObject,
          status: MessageStatus.UNREAD,
        })
        .exec(),

      // 总消息数（排除已删除）
      this.messageModel
        .countDocuments({
          uid: uidObject,
          status: { $ne: MessageStatus.DELETED },
        })
        .exec(),

      // 按类型统计
      this.messageModel
        .aggregate([
          {
            $match: {
              uid: uidObject,
              status: { $ne: MessageStatus.DELETED },
            },
          },
          {
            $group: {
              _id: '$type',
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),

      // 按优先级统计
      this.messageModel
        .aggregate([
          {
            $match: {
              uid: uidObject,
              status: { $ne: MessageStatus.DELETED },
            },
          },
          {
            $group: {
              _id: '$priority',
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
    ]);

    const typeStats: Record<MessageType, number> = Object.values(MessageType).reduce(
      (acc, type) => {
        acc[type] = 0;
        return acc;
      },
      {} as Record<MessageType, number>,
    );

    byType.forEach((item: AggregateCountItem) => {
      typeStats[item._id as MessageType] = item.count;
    });

    const priorityStats: Record<MessagePriority, number> = Object.values(MessagePriority).reduce(
      (acc, priority) => {
        acc[priority] = 0;
        return acc;
      },
      {} as Record<MessagePriority, number>,
    );

    byPriority.forEach((item: AggregateCountItem) => {
      priorityStats[item._id as MessagePriority] = item.count;
    });

    return {
      unreadCount,
      totalCount,
      byType: typeStats,
      byPriority: priorityStats,
    };
  }

  /**
   * 清理过期消息（物理删除）
   */
  async cleanupExpiredMessages(): Promise<number> {
    const session = await this.messageModel.startSession();
    let result: DeleteResult;

    await execDAOCommand(
      async () => {
        result = (await this.messageModel
          .deleteMany(
            {
              expiresAt: { $lt: new Date() },
            },
            { session },
          )
          .exec()) as DeleteResult;
      },
      '清理过期消息失败',
      this.messageModel,
    );

    this.logger.log(`清理过期消息: ${result.deletedCount} 条`);
    return result.deletedCount;
  }

  /**
   * 获取关联业务的消息
   */
  async getMessagesByRelatedId(
    uid: string,
    relatedId: string,
    relatedType: string,
  ): Promise<MessageModel[]> {
    return this.messageModel
      .find({
        uid: new Types.ObjectId(uid),
        relatedId,
        relatedType,
        status: { $ne: MessageStatus.DELETED },
      })
      .sort({ createdTime: -1 })
      .exec() as unknown as MessageModel[];
  }
}

