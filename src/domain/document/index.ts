import { Schema, Document } from 'mongoose';

// 文档状态枚举
export enum DocumentState {
  PENDING = 'PENDING',  // 审核中
  REJECTED = 'REJECTED', // 已拒绝
  APPROVED = 'APPROVED'  // 已通过
}

// 文档模型接口
export interface DocumentModel extends Document {
  docId?: string;
  uid?: Schema.Types.ObjectId;
  name: string;
  type: string;
  size: string;
  data: Buffer;
  lastModified: string;
  arrayBuffer?: string;
  webkitRelativePath: string;
  slice: string;
  stream: string;
  text: string;
  file: Buffer;
  state: DocumentState;
  reviewNote?: string;
  createdUser: string;
  createdTime: Date;
  updateTime: Date;
}

