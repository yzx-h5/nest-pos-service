import { Schema, model } from 'mongoose';
import { AISessionModel } from '../../domain/ai-session';

const AI_SESSION_NAME = 'AISession';

export const AISessionSchema = new Schema<AISessionModel>(
  {
    id: {
      type: String,
      unique: true,
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 500,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    lastMessage: {
      type: String,
      maxlength: 100,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: AI_SESSION_NAME,
    timestamps: true, // 自动管理 createdAt 和 updatedAt
  },
);

// 创建复合索引用于查询优化
AISessionSchema.index({ userId: 1, updatedAt: -1 });

export default model<AISessionModel>(AI_SESSION_NAME, AISessionSchema);
