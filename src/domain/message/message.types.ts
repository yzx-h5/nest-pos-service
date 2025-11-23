import { Document, Schema, Types } from 'mongoose';

// 消息类型枚举
export enum MessageType {
  SYSTEM = 'SYSTEM', // 系统消息
  REVIEW_APPROVED = 'REVIEW_APPROVED', // 审核通过
  REVIEW_REJECTED = 'REVIEW_REJECTED', // 审核拒绝
  REVIEW_PENDING = 'REVIEW_PENDING', // 待审核
  NOTIFICATION = 'NOTIFICATION', // 通知
}

// 消息状态枚举
export enum MessageStatus {
  UNREAD = 'UNREAD', // 未读
  READ = 'READ', // 已读
  DELETED = 'DELETED', // 已删除
}

// 消息优先级枚举
export enum MessagePriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

// 消息模型接口
export interface MessageModel extends Document<Types.ObjectId> {
  _id: Types.ObjectId;
  uid: Schema.Types.ObjectId; // 接收消息的用户ID
  type: MessageType; // 消息类型
  status: MessageStatus; // 消息状态
  priority: MessagePriority; // 优先级
  title: string; // 消息标题
  content: string; // 消息内容
  relatedId?: string; // 关联的业务ID（如产品pid、订单id等）
  relatedType?: string; // 关联的业务类型（如product、order等）
  metadata?: Record<string, unknown>; // 元数据，存储额外信息
  readTime?: Date; // 已读时间
  createdTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  expiresAt?: Date; // 过期时间（可选，用于自动清理旧消息）
}

// 创建消息请求DTO
export interface CreateMessageDto {
  uid: string;
  type: MessageType;
  title: string;
  content: string;
  priority?: MessagePriority;
  relatedId?: string;
  relatedType?: string;
  metadata?: Record<string, unknown>;
  expiresAt?: Date;
}

// 消息查询参数
export interface MessageQueryDto {
  uid: string;
  type?: MessageType;
  status?: MessageStatus;
  priority?: MessagePriority;
  page?: number;
  pageSize?: number;
  startDate?: Date;
  endDate?: Date;
}

// 消息统计
export interface MessageStats {
  unreadCount: number;
  totalCount: number;
  byType: Record<MessageType, number>;
  byPriority: Record<MessagePriority, number>;
}

// 分页查询结果
export interface QueryMessageResponse {
  total: number;
  page: number;
  pageSize: number;
  records: MessageModel[];
}

// 聚合查询结果项
export interface AggregateCountItem {
  _id: MessageType | MessagePriority;
  count: number;
}

// MongoDB 更新操作结果
export interface UpdateResult {
  modifiedCount: number;
}

// MongoDB 删除操作结果
export interface DeleteResult {
  deletedCount: number;
}

