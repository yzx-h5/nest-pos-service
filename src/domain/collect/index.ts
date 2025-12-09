import { Document } from 'mongoose';

// 收藏模型接口
export interface CollectModel extends Document {
  pid: string;
  uid: string[];
  createdTime: Date;
  updateTime: Date;
}
