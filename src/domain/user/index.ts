import { Document } from 'mongoose';

// 用户模型接口（用于 Mongoose）
export interface UserModel extends Document {
  _id: string;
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

