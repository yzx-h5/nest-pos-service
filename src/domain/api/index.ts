import { Schema, Document } from 'mongoose';

// API 模型接口
export interface ApiModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  key: string;
  value: string;
  method: string;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

export * from './api-response.types';

