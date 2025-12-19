import { Schema, Document } from 'mongoose';

// 用户数据接口
export interface UserModel extends Document {
  _id: Schema.Types.ObjectId;
  username: string;
  email: string;
  realName: string;
  mobile: string;
  password: string;
  avatar: string;
  shippingAddress: object;
  role: string;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

export * from './user-response.types';

