import { Schema, Document } from 'mongoose';

// AI会话消息模型接口（用于 Mongoose）
export interface AISessionMessageModel extends Document {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  createdAt: Date;
}
