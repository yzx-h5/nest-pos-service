import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { AISessionModel } from '@/domain/ai-session';

@Injectable()
export class AISessionDAO {
  private readonly logger = new Logger(AISessionDAO.name);

  constructor(
    @InjectModel('AISession') private readonly aiSessionModel: Model<AISessionModel>,
  ) {}

  // 创建新会话
  async create(data: { title: string; userId: string }): Promise<AISessionModel> {
    try {
      const sessionData = {
        id: `session_${uuidv4()}`,
        title: data.title,
        userId: data.userId,
        messageCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const session = new this.aiSessionModel(sessionData);
      return await session.save();
    } catch (error) {
      this.logger.error(`创建AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 根据ID查找会话
  async findById(id: string): Promise<AISessionModel | null> {
    try {
      return await this.aiSessionModel.findOne({ id }).exec();
    } catch (error) {
      this.logger.error(`查找AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 获取用户的会话列表（分页）
  async findByUserId(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    sessions: AISessionModel[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const skip = (page - 1) * limit;
      
      const [sessions, total] = await Promise.all([
        this.aiSessionModel
          .find({ userId })
          .sort({ updatedAt: -1 }) // 按更新时间倒序
          .skip(skip)
          .limit(limit)
          .exec(),
        this.aiSessionModel.countDocuments({ userId }).exec(),
      ]);

      return { sessions, total, page, limit };
    } catch (error) {
      this.logger.error(`获取用户会话列表失败: ${error.message}`);
      throw error;
    }
  }

  // 更新会话信息
  async updateById(
    id: string,
    updateData: {
      title?: string;
      lastMessage?: string;
      messageCount?: number;
    },
  ): Promise<AISessionModel | null> {
    try {
      const updateFields = {
        ...updateData,
        updatedAt: new Date(),
      };

      return await this.aiSessionModel
        .findOneAndUpdate({ id }, { $set: updateFields }, { new: true })
        .exec();
    } catch (error) {
      this.logger.error(`更新AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 删除会话
  async deleteById(id: string): Promise<boolean> {
    try {
      const result = await this.aiSessionModel.deleteOne({ id }).exec();
      return result.deletedCount > 0;
    } catch (error) {
      this.logger.error(`删除AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 批量删除会话
  async batchDelete(ids: string[]): Promise<number> {
    try {
      const result = await this.aiSessionModel.deleteMany({ id: { $in: ids } }).exec();
      return result.deletedCount;
    } catch (error) {
      this.logger.error(`批量删除AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 检查会话是否属于用户
  async checkSessionOwnership(sessionId: string, userId: string): Promise<boolean> {
    try {
      const session = await this.aiSessionModel.findOne({ id: sessionId, userId }).exec();
      return !!session;
    } catch (error) {
      this.logger.error(`检查会话所有权失败: ${error.message}`);
      throw error;
    }
  }

  // 增加消息计数
  async incrementMessageCount(sessionId: string): Promise<void> {
    try {
      await this.aiSessionModel
        .findOneAndUpdate(
          { id: sessionId },
          { 
            $inc: { messageCount: 1 },
            $set: { updatedAt: new Date() }
          }
        )
        .exec();
    } catch (error) {
      this.logger.error(`增加消息计数失败: ${error.message}`);
      throw error;
    }
  }
}
