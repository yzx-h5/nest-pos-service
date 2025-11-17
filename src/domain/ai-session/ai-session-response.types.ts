// AI会话响应类型定义

// 会话信息（用于API响应，不包含Mongoose Document的方法）
export interface AISessionInfo {
  id: string;
  title: string;
  userId: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  messageCount: number;
  lastMessage?: string;
}

// 会话消息信息（用于API响应）
export interface AISessionMessageInfo {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  createdAt: string; // ISO string
}

// 创建会话响应
export interface CreateSessionResponse {
  session: AISessionInfo;
}

// 获取会话列表响应
export interface GetSessionsResponse {
  sessions: AISessionInfo[];
  total: number;
  page: number;
  limit: number;
}

// 获取会话消息列表响应
export interface GetSessionMessagesResponse {
  messages: AISessionMessageInfo[];
  total: number;
  page: number;
  limit: number;
}

// 保存消息响应
export interface SaveMessageResponse {
  message: AISessionMessageInfo;
}

// 更新会话响应
export interface UpdateSessionResponse extends AISessionInfo {}

// 删除会话响应（空响应体）
export interface DeleteSessionResponse {}

// 批量删除会话响应
export interface BatchDeleteSessionsResponse {
  deleted: number;
}

