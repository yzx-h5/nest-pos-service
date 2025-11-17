import { Schema, Document } from 'mongoose';

// 角色模型接口
export interface RoleModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  roleName: string;
  roleCode: string;
  description?: string;
  apiPermissions: string[]; // API权限列表
  routePermissions: string[]; // 路由权限列表
  status: 'active' | 'inactive';
  createdTime: Date;
  updateTime: Date;
}

// 导出响应类型
export * from './role-response.types';

