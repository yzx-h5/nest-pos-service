import { Schema, model } from 'mongoose';
import { AISessionMessageModel } from '../../domain/ai-session';

const AI_SESSION_MESSAGE_NAME = 'AISessionMessage';

export const AISessionMessageSchema = new Schema<AISessionMessageModel>(
  {
    id: {
      type: String,
      unique: true,
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    timestamp: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: AI_SESSION_MESSAGE_NAME,
    timestamps: true, // 自动管理 createdAt
  },
);

// 创建复合索引用于查询优化
AISessionMessageSchema.index({ sessionId: 1, createdAt: 1 });

export default model<AISessionMessageModel>(AI_SESSION_MESSAGE_NAME, AISessionMessageSchema);
