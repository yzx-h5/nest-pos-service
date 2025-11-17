import { UserRoleModel } from './index';
import { RoleModel } from '../role';

// 用户角色信息（包含角色详情）
export interface UserRoleWithDetails {
  id: string;
  userId: string | { _id: string; username?: string; email?: string; realName?: string };
  roleId?: RoleModel | string;
  assignedBy?: string | { _id: string; username?: string; email?: string };
  assignedTime: Date;
  expiryTime?: Date;
  status: 'active' | 'inactive' | 'expired';
  createdTime: Date;
  updateTime: Date;
  [key: string]: unknown; // 允许其他动态属性，但使用 unknown 而不是 any
}

// 用户权限信息
export interface UserPermissions {
  apiPermissions: string[];
  routePermissions: string[];
  roles: string[];
}

// 分配用户角色响应
export interface AssignUserRolesResponse {
  message: string;
  assignments: UserRoleModel[];
}

// 移除用户角色响应
export interface RemoveUserRolesResponse {
  message: string;
  removedCount: number;
  requestedCount: number;
}

// 获取用户角色响应
export interface GetUserRolesResponse {
  userRoles: UserRoleWithDetails[];
  permissions: UserPermissions;
  summary: {
    totalRoles: number;
    totalApiPermissions: number;
    totalRoutePermissions: number;
  };
}

// 角色信息摘要
export interface RoleSummary {
  id: string;
  roleName: string;
  roleCode: string;
  description?: string;
}

// 获取角色用户响应
export interface GetRoleUsersResponse {
  role: RoleSummary;
  users: UserRoleWithDetails[];
  summary: {
    totalUsers: number;
  };
}

// 角色权限信息
export interface RolePermissions {
  apiPermissions: string[];
  routePermissions: string[];
}

// 分配角色权限响应
export interface AssignRolePermissionsResponse {
  role: RoleModel | null;
  permissions: RolePermissions;
}

// 获取用户权限响应
export interface GetUserPermissionsResponse {
  userId: string;
  permissions: UserPermissions;
  summary: {
    totalApiPermissions: number;
    totalRoutePermissions: number;
    roles: string[];
  };
}

// 检查用户权限响应
export interface CheckUserPermissionResponse {
  userId: string;
  permission: string;
  hasPermission: boolean;
}

// 更新过期角色响应
export interface UpdateExpiredRolesResponse {
  updatedCount: number;
}

// 移除所有用户角色响应
export interface RemoveAllUserRolesResponse {
  removedCount: number;
}

// 移除角色所有用户响应
export interface RemoveAllRoleUsersResponse {
  removedCount: number;
}

// 获取所有权限响应
export interface GetAllPermissionsResponse {
  apiPermissions: string[];
  routePermissions: string[];
  summary: {
    totalApiPermissions: number;
    totalRoutePermissions: number;
    totalRoles: number;
  };
}

// 角色权限更新数据
export interface RolePermissionsUpdateData {
  apiPermissions?: string[];
  routePermissions?: string[];
  updateTime?: Date;
}

