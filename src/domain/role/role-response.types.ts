import { RoleModel } from './index';
import { MenuItemModel } from '../menu';

// 路由树节点
export interface RouteTreeNode {
  id: string;
  title: string;
  path: string;
  componentPath: string;
  icon?: string;
  parentId?: string;
  level?: number;
  order?: number;
  children: RouteTreeNode[];
}

// 分页查询响应
export interface QueryRoleResponse {
  total: number;
  page: number;
  pageSize: number;
  records: RoleModel[];
  filters: Record<string, unknown>;
}

// 创建角色响应
export interface CreateRoleResponse {
  role: RoleModel;
}

// 获取角色响应
export interface GetRoleResponse {
  role: RoleModel;
}

// 更新角色响应
export interface UpdateRoleResponse {
  role: RoleModel;
}

// 删除角色响应
export interface DeleteRoleResponse {
  id: string;
}

// 批量删除角色响应
export interface BatchDeleteRoleResponse {
  deletedCount: number;
  requestedCount: number;
}

// 获取所有活跃角色响应
export interface GetAllActiveRolesResponse {
  roles: RoleModel[];
}

// 角色权限和路由树响应
export interface GetRolePermissionsAndRouteTreeResponse {
  roleId: string;
  roleName: string;
  roleCode: string;
  apiPermissions: string[];
  routePermissions: string[];
  routeTree: RouteTreeNode[];
  summary: {
    totalApiPermissions: number;
    totalRoutePermissions: number;
    totalRoutes: number;
  };
}

// 获取所有权限和路由树响应
export interface GetAllPermissionsAndRouteTreeResponse {
  apiPermissions: string[];
  routePermissions: string[];
  routeTree: RouteTreeNode[];
  summary: {
    totalApiPermissions: number;
    totalRoutePermissions: number;
    totalRoutes: number;
    totalActiveMenus: number;
  };
}

// 角色更新数据
export interface RoleUpdateData {
  roleName?: string;
  roleCode?: string;
  description?: string;
  apiPermissions?: string[];
  routePermissions?: string[];
  status?: 'active' | 'inactive';
  updateTime?: Date;
}

