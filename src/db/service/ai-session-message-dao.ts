import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { AISessionMessageModel } from '@/domain/ai-session';
import { execDAOCommand } from '@/utils/mongo';

@Injectable()
export class AISessionMessageDAO {
  private readonly logger = new Logger(AISessionMessageDAO.name);

  constructor(
    @InjectModel('AISessionMessage') private readonly aiSessionMessageModel: Model<AISessionMessageModel>,
  ) {}

  // 创建新消息
  async create(data: {
    sessionId: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }): Promise<AISessionMessageModel> {
    try {
      const messageData = {
        id: `message_${uuidv4()}`,
        sessionId: data.sessionId,
        role: data.role,
        content: data.content,
        timestamp: data.timestamp,
        createdAt: new Date(),
      };

      let result: AISessionMessageModel;
      await execDAOCommand(
        async () => {
          const message = new this.aiSessionMessageModel(messageData);
          result = await message.save();
        },
        '',
        this.aiSessionMessageModel,
        true,
      );
      return result;
    } catch (error) {
      this.logger.error(`创建AI会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 根据会话ID获取消息列表（分页）
  async findBySessionId(
    sessionId: string,
    page: number = 1,
    limit: number = 100,
  ): Promise<{
    messages: AISessionMessageModel[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const skip = (page - 1) * limit;
      let messages: AISessionMessageModel[] = [];
      let total = 0;

      await execDAOCommand(
        async () => {
          [messages, total] = await Promise.all([
            this.aiSessionMessageModel
              .find({ sessionId })
              .sort({ createdAt: 1 })
              .skip(skip)
              .limit(limit)
              .exec(),
            this.aiSessionMessageModel.countDocuments({ sessionId }).exec(),
          ]);
        },
        '',
        this.aiSessionMessageModel,
      );

      return { messages, total, page, limit };
    } catch (error) {
      this.logger.error(`获取会话消息列表失败: ${error.message}`);
      throw error;
    }
  }

  // 根据会话ID删除所有消息
  async deleteBySessionId(sessionId: string): Promise<number> {
    try {
      let deleted = 0;
      await execDAOCommand(
        async () => {
          const result = await this.aiSessionMessageModel.deleteMany({ sessionId }).exec();
          deleted = result.deletedCount || 0;
        },
        '',
        this.aiSessionMessageModel,
        true,
      );
      return deleted;
    } catch (error) {
      this.logger.error(`删除会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 批量删除消息（根据会话ID列表）
  async batchDeleteBySessionIds(sessionIds: string[]): Promise<number> {
    try {
      let deleted = 0;
      await execDAOCommand(
        async () => {
          const result = await this.aiSessionMessageModel
            .deleteMany({ sessionId: { $in: sessionIds } })
            .exec();
          deleted = result.deletedCount || 0;
        },
        '',
        this.aiSessionMessageModel,
        true,
      );
      return deleted;
    } catch (error) {
      this.logger.error(`批量删除会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 获取会话的最后一条消息
  async getLastMessage(sessionId: string): Promise<AISessionMessageModel | null> {
    try {
      let result: AISessionMessageModel | null;
      await execDAOCommand(
        async () => {
          result = await this.aiSessionMessageModel
            .findOne({ sessionId })
            .sort({ createdAt: -1 })
            .exec();
        },
        '',
        this.aiSessionMessageModel,
      );
      return result;
    } catch (error) {
      this.logger.error(`获取最后一条消息失败: ${error.message}`);
      throw error;
    }
  }
}
