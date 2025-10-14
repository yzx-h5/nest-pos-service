import { Schema, Document } from 'mongoose';

// AI会话模型接口（用于 Mongoose）
export interface AISessionModel extends Document {
  id: string;
  title: string;
  userId: string;
  messageCount: number;
  lastMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}
