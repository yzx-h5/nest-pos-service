// 用户数据接口
export interface UserModel {
  _id?: string;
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

