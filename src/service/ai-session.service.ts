import { Injectable, Logger } from '@nestjs/common';
import { Request } from 'express';
import { get } from 'lodash';
import { AISessionDAO } from '@/db/service/ai-session-dao';
import { AISessionMessageDAO } from '@/db/service/ai-session-message-dao';
import {
  CreateAISessionModel,
  GetAISessionsModel,
  GetAISessionMessagesModel,
  CreateAISessionMessageModel,
  UpdateAISessionModel,
  BatchDeleteAISessionsModel,
} from '@/joi-validation/model/ai-session';
import {
  CreateSessionResponse,
  GetSessionsResponse,
  GetSessionMessagesResponse,
  SaveMessageResponse,
  UpdateSessionResponse,
  DeleteSessionResponse,
  BatchDeleteSessionsResponse,
} from '@/domain/ai-session';

@Injectable()
export class AISessionService {
  private readonly logger = new Logger(AISessionService.name);

  constructor(
    private readonly aiSessionDAO: AISessionDAO,
    private readonly aiSessionMessageDAO: AISessionMessageDAO,
  ) {}

  // 创建新会话
  async createSession(body: CreateAISessionModel, request: Request): Promise<CreateSessionResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      // 验证用户ID是否匹配
      if (body.userId !== userId) {
        throw new Error('用户ID不匹配');
      }

      this.logger.log(`创建AI会话: ${body.title} for user: ${userId}`);
      
      const session = await this.aiSessionDAO.create({
        title: body.title,
        userId: body.userId,
      });

      return {
        session: {
          id: session.id,
          title: session.title,
          userId: session.userId,
          createdAt: session.createdAt.toISOString(),
          updatedAt: session.updatedAt.toISOString(),
          messageCount: session.messageCount,
          lastMessage: session.lastMessage,
        },
      };
    } catch (error) {
      this.logger.error(`创建AI会话失败: ${error.message}`);
      throw error;
    }
  }

  // 获取用户的会话列表
  async getSessions(query: GetAISessionsModel, request: Request): Promise<GetSessionsResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      if (query.userId !== userId) {
        throw new Error('用户ID不匹配');
      }

      this.logger.log(`获取用户会话列表: ${userId}, page: ${query.page}, limit: ${query.limit}`);
      
      const result = await this.aiSessionDAO.findByUserId(
        query.userId,
        query.page || 1,
        query.limit || 20,
      );

      return {
        sessions: result.sessions.map(session => ({
          id: session.id,
          title: session.title,
          userId: session.userId,
          createdAt: session.createdAt.toISOString(),
          updatedAt: session.updatedAt.toISOString(),
          messageCount: session.messageCount,
          lastMessage: session.lastMessage,
        })),
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    } catch (error) {
      this.logger.error(`获取会话列表失败: ${error.message}`);
      throw error;
    }
  }

  // 获取会话的消息列表
  async getSessionMessages(
    sessionId: string,
    query: GetAISessionMessagesModel,
    request: Request,
  ): Promise<GetSessionMessagesResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      // 验证会话是否属于当前用户
      const isOwner = await this.aiSessionDAO.checkSessionOwnership(sessionId, userId);
      if (!isOwner) {
        throw new Error('无权访问该会话');
      }

      this.logger.log(`获取会话消息: ${sessionId}, page: ${query.page}, limit: ${query.limit}`);
      
      const result = await this.aiSessionMessageDAO.findBySessionId(
        sessionId,
        query.page || 1,
        query.limit || 100,
      );

      return {
        messages: result.messages.map(message => ({
          id: message.id,
          sessionId: message.sessionId,
          role: message.role,
          content: message.content,
          timestamp: message.timestamp,
          createdAt: message.createdAt.toISOString(),
        })),
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    } catch (error) {
      this.logger.error(`获取会话消息失败: ${error.message}`);
      throw error;
    }
  }

  // 保存消息到会话
  async saveMessage(
    sessionId: string,
    body: CreateAISessionMessageModel,
    request: Request,
  ): Promise<SaveMessageResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      // 验证会话是否属于当前用户
      const isOwner = await this.aiSessionDAO.checkSessionOwnership(sessionId, userId);
      if (!isOwner) {
        throw new Error('无权访问该会话');
      }

      this.logger.log(`保存消息到会话: ${sessionId}, role: ${body.role}`);
      
      // 创建消息
      const message = await this.aiSessionMessageDAO.create({
        sessionId,
        role: body.role,
        content: body.content,
        timestamp: body.timestamp,
      });

      // 更新会话信息
      const lastMessagePreview = body.content.length > 100 
        ? body.content.substring(0, 100) + '...'
        : body.content;

      await Promise.all([
        this.aiSessionDAO.incrementMessageCount(sessionId),
        this.aiSessionDAO.updateById(sessionId, {
          lastMessage: lastMessagePreview,
        }),
      ]);

      return {
        message: {
          id: message.id,
          sessionId: message.sessionId,
          role: message.role,
          content: message.content,
          timestamp: message.timestamp,
          createdAt: message.createdAt.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error(`保存消息失败: ${error.message}`);
      throw error;
    }
  }

  // 更新会话信息
  async updateSession(
    sessionId: string,
    body: UpdateAISessionModel,
    request: Request,
  ): Promise<UpdateSessionResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      // 验证会话是否属于当前用户
      const isOwner = await this.aiSessionDAO.checkSessionOwnership(sessionId, userId);
      if (!isOwner) {
        throw new Error('无权访问该会话');
      }

      this.logger.log(`更新会话: ${sessionId}`);
      
      const session = await this.aiSessionDAO.updateById(sessionId, body);
      if (!session) {
        throw new Error('会话不存在');
      }

      return {
        id: session.id,
        title: session.title,
        userId: session.userId,
        createdAt: session.createdAt.toISOString(),
        updatedAt: session.updatedAt.toISOString(),
        messageCount: session.messageCount,
        lastMessage: session.lastMessage,
      };
    } catch (error) {
      this.logger.error(`更新会话失败: ${error.message}`);
      throw error;
    }
  }

  // 删除会话
  async deleteSession(sessionId: string, request: Request): Promise<DeleteSessionResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      // 验证会话是否属于当前用户
      const isOwner = await this.aiSessionDAO.checkSessionOwnership(sessionId, userId);
      if (!isOwner) {
        throw new Error('无权访问该会话');
      }

      this.logger.log(`删除会话: ${sessionId}`);
      
      // 使用事务删除会话和消息
      const [sessionDeleted, messagesDeleted] = await Promise.all([
        this.aiSessionDAO.deleteById(sessionId),
        this.aiSessionMessageDAO.deleteBySessionId(sessionId),
      ]);

      if (!sessionDeleted) {
        throw new Error('会话不存在');
      }

      this.logger.log(`删除会话成功: ${sessionId}, 同时删除了 ${messagesDeleted} 条消息`);
      
      return {}; // 空响应体
    } catch (error) {
      this.logger.error(`删除会话失败: ${error.message}`);
      throw error;
    }
  }

  // 批量删除会话
  async batchDeleteSessions(body: BatchDeleteAISessionsModel, request: Request): Promise<BatchDeleteSessionsResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log(`批量删除会话: ${body.sessionIds.length} 个`);
      
      // 验证所有会话都属于当前用户
      const ownershipChecks = await Promise.all(
        body.sessionIds.map(sessionId => 
          this.aiSessionDAO.checkSessionOwnership(sessionId, userId)
        )
      );

      const unauthorizedSessions = body.sessionIds.filter((_, index) => !ownershipChecks[index]);
      if (unauthorizedSessions.length > 0) {
        throw new Error(`无权访问以下会话: ${unauthorizedSessions.join(', ')}`);
      }

      // 批量删除会话和消息
      const [sessionsDeleted, messagesDeleted] = await Promise.all([
        this.aiSessionDAO.batchDelete(body.sessionIds),
        this.aiSessionMessageDAO.batchDeleteBySessionIds(body.sessionIds),
      ]);

      this.logger.log(`批量删除完成: ${sessionsDeleted} 个会话, ${messagesDeleted} 条消息`);
      
      return {
        deleted: sessionsDeleted,
      };
    } catch (error) {
      this.logger.error(`批量删除会话失败: ${error.message}`);
      throw error;
    }
  }
}
