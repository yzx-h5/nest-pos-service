import { Schema, model } from 'mongoose';
import { MessageModel, MessageType, MessageStatus, MessagePriority } from '../../domain/message';

const MESSAGE_NAME = 'Message';

export const MessageSchema = new Schema<MessageModel>(
  {
    uid: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // 添加索引以优化查询性能
    },
    type: {
      type: String,
      enum: Object.values(MessageType),
      required: true,
      default: MessageType.SYSTEM,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(MessageStatus),
      required: true,
      default: MessageStatus.UNREAD,
      index: true,
    },
    priority: {
      type: String,
      enum: Object.values(MessagePriority),
      default: MessagePriority.NORMAL,
      index: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    content: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    relatedId: {
      type: String,
      index: true,
    },
    relatedType: {
      type: String,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    readTime: {
      type: Date,
    },
    createdTime: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      index: true, // 添加TTL索引支持
    },
  },
  {
    collection: MESSAGE_NAME,
    timestamps: false, // 我们手动管理时间戳
  },
);

// 创建复合索引以优化常见查询
MessageSchema.index({ uid: 1, status: 1, createdTime: -1 });
MessageSchema.index({ uid: 1, type: 1, createdTime: -1 });
MessageSchema.index({ uid: 1, priority: 1, createdTime: -1 });

// TTL索引：自动删除过期消息
MessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default model<MessageModel>(MESSAGE_NAME, MessageSchema);

