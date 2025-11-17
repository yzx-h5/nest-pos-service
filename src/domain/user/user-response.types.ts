import { UserModel } from './index';

// 用户角色简化信息
export interface UserRoleInfo {
  roleName: string;
  id: string;
}

// 带角色的用户信息
export interface UserWithRoles extends UserModel {
  roles: UserRoleInfo[];
}

// 分页查询响应
export interface QueryUserResponse {
  total: number;
  page: number;
  pageSize: number;
  records: UserWithRoles[];
  filters: Record<string, unknown>;
}

// 创建用户响应
export interface CreateUserResponse {
  user: UserModel;
}

// 获取用户响应
export interface GetUserResponse {
  user: UserModel;
}

// 更新用户响应
export interface UpdateUserResponse {
  user: UserModel;
}

// 删除用户响应
export interface DeleteUserResponse {
  success: boolean;
}

// 用户创建请求数据
export interface CreateUserData {
  email: string;
  username: string;
  password?: string;
  avatar?: string;
  role?: string;
  realName?: string;
}

