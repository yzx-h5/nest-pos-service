import { Schema, Document } from 'mongoose';

// 用户角色关联模型接口
export interface UserRoleModel extends Document {
  id: string;
  userId: Schema.Types.ObjectId;
  roleId: string;
  assignedBy?: Schema.Types.ObjectId; // 分配者
  assignedTime: Date;
  expiryTime?: Date; // 角色过期时间（可选）
  status: 'active' | 'inactive' | 'expired';
  createdTime: Date;
  updateTime: Date;
}

// 导出响应类型
export * from './user-role-response.types';

