import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { AISessionMessageModel } from '@/domain/ai-session';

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

      const message = new this.aiSessionMessageModel(messageData);
      return await message.save();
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
      
      const [messages, total] = await Promise.all([
        this.aiSessionMessageModel
          .find({ sessionId })
          .sort({ createdAt: 1 }) // 按创建时间正序
          .skip(skip)
          .limit(limit)
          .exec(),
        this.aiSessionMessageModel.countDocuments({ sessionId }).exec(),
      ]);

      return { messages, total, page, limit };
    } catch (error) {
      this.logger.error(`获取会话消息列表失败: ${error.message}`);
      throw error;
    }
  }

  // 根据会话ID删除所有消息
  async deleteBySessionId(sessionId: string): Promise<number> {
    try {
      const result = await this.aiSessionMessageModel.deleteMany({ sessionId }).exec();
      return result.deletedCount;
    } catch (error) {
      this.logger.error(`删除会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 批量删除消息（根据会话ID列表）
  async batchDeleteBySessionIds(sessionIds: string[]): Promise<number> {
    try {
      const result = await this.aiSessionMessageModel
        .deleteMany({ sessionId: { $in: sessionIds } })
        .exec();
      return result.deletedCount;
    } catch (error) {
      this.logger.error(`批量删除会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 获取会话的最后一条消息
  async getLastMessage(sessionId: string): Promise<AISessionMessageModel | null> {
    try {
      return await this.aiSessionMessageModel
        .findOne({ sessionId })
        .sort({ createdAt: -1 })
        .exec();
    } catch (error) {
      this.logger.error(`获取最后一条消息失败: ${error.message}`);
      throw error;
    }
  }
}
