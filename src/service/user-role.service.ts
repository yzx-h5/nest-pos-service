import { get } from 'lodash';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { 
  AssignUserRoleModel,
  RemoveUserRoleModel,
  GetUserRolesModel,
  AssignRolePermissionsModel,
  GetRoleUsersModel
} from '@/joi-validation/model/user-role';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { RoleDAO } from '@/db/service/role-dao';
import {
  AssignUserRolesResponse,
  RemoveUserRolesResponse,
  GetUserRolesResponse,
  GetRoleUsersResponse,
  AssignRolePermissionsResponse,
  GetUserPermissionsResponse,
  CheckUserPermissionResponse,
  UpdateExpiredRolesResponse,
  RemoveAllUserRolesResponse,
  RemoveAllRoleUsersResponse,
  GetAllPermissionsResponse,
  RolePermissionsUpdateData
} from '@/domain/user-role';

@Injectable()
export class UserRoleService {
  constructor(
    private readonly userRoleDAO: UserRoleDAO,
    private readonly roleDAO: RoleDAO
  ) {}

  // 为用户分配角色
  async assignUserRoles(body: AssignUserRoleModel, request: Request): Promise<AssignUserRolesResponse> {
    try {
      const { _id: assignedBy } = get(request, 'user');
      const { userId, roleIds, expiryTime } = body;
      const result = await this.userRoleDAO.assignRolesToUser(
        userId, 
        roleIds, 
        assignedBy, 
        expiryTime
      );

      return {
        message: `成功为用户分配 ${result.length} 个角色`,
        assignments: result
      };
    } catch (error) {
      return error;
    }
  }

  // 移除用户的角色
  async removeUserRoles(body: RemoveUserRoleModel, request: Request): Promise<RemoveUserRolesResponse> {
    try {
      const { userId, roleIds } = body;
      const removedCount = await this.userRoleDAO.removeRolesFromUser(userId, roleIds);
      return {
        message: `成功移除用户的 ${removedCount} 个角色`,
        removedCount,
        requestedCount: roleIds.length
      };
    } catch (error) {
      return error;
    }
  }

  // 获取用户的所有角色
  async getUserRoles(body: GetUserRolesModel, request: Request): Promise<GetUserRolesResponse> {
    try {
      const { userId } = body;

      const userRoles = await this.userRoleDAO.getUserRoles(userId);
      const userPermissions = await this.userRoleDAO.getUserPermissions(userId);

      return {
        userRoles,
        permissions: userPermissions,
        summary: {
          totalRoles: userRoles.length,
          totalApiPermissions: userPermissions.apiPermissions.length,
          totalRoutePermissions: userPermissions.routePermissions.length
        }
      };
    } catch (error) {
      return error;
    }
  }

  // 获取角色下的所有用户
  async getRoleUsers(body: GetRoleUsersModel, request: Request): Promise<GetRoleUsersResponse> {
    try {
      const { roleId } = body;
      const role = await this.roleDAO.findById(roleId);
      if (!role) {
        throw new RegistrationError('角色不存在');
      }

      const roleUsers = await this.userRoleDAO.getRoleUsers(roleId);

      return {
        role: {
          id: role.id,
          roleName: role.roleName,
          roleCode: role.roleCode,
          description: role.description
        },
        users: roleUsers,
        summary: {
          totalUsers: roleUsers.length
        }
      };
    } catch (error) {
      return error;
    }
  }

  // 为角色分配权限
  async assignRolePermissions(body: AssignRolePermissionsModel, request: Request): Promise<AssignRolePermissionsResponse> {
    try {
      const { roleId, apiPermissions, routePermissions } = body;
      const existingRole = await this.roleDAO.findById(roleId);
      if (!existingRole) throw new RegistrationError('角色不存在');
      const updateData: RolePermissionsUpdateData = {};
      if (apiPermissions !== undefined) {
        updateData.apiPermissions = apiPermissions;
      }
      if (routePermissions !== undefined) {
        updateData.routePermissions = routePermissions;
      }

      const result = await this.roleDAO.updateById(roleId, updateData);

      return {
        role: result,
        permissions: {
          apiPermissions: result?.apiPermissions || [],
          routePermissions: result?.routePermissions || []
        }
      };
    } catch (error) {
      return error;
    }
  }

  // 获取用户的有效权限
  async getUserPermissions(userId: string, request: Request): Promise<GetUserPermissionsResponse> {
    try {
      const permissions = await this.userRoleDAO.getUserPermissions(userId);
      return {
        userId,
        permissions,
        summary: {
          totalApiPermissions: permissions.apiPermissions.length,
          totalRoutePermissions: permissions.routePermissions.length,
          roles: permissions.roles
        }
      };
    } catch (error) {
      return error;
    }
  }

  // 检查用户是否有特定权限
  async checkUserPermission(userId: string, permission: string, request: Request): Promise<CheckUserPermissionResponse> {
    try {
      const hasPermission = await this.userRoleDAO.checkUserPermission(userId, permission);
      return {
        userId,
        permission,
        hasPermission
      };
    } catch (error) {
      return error;
    }
  }

  // 批量更新过期的角色
  async updateExpiredRoles(request: Request): Promise<UpdateExpiredRolesResponse> {
    try {
      const updatedCount = await this.userRoleDAO.updateExpiredRoles();
      return {
        updatedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 移除用户的所有角色
  async removeAllUserRoles(userId: string, request: Request): Promise<RemoveAllUserRolesResponse> {
    try {
      const removedCount = await this.userRoleDAO.removeAllUserRoles(userId);
      return {
        removedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 移除角色的所有用户
  async removeAllRoleUsers(roleId: string, request: Request): Promise<RemoveAllRoleUsersResponse> {
    try {
      const removedCount = await this.userRoleDAO.removeAllRoleUsers(roleId);
      return {
        removedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 获取所有权限列表（用于前端选择）
  async getAllPermissions(request: Request): Promise<GetAllPermissionsResponse> {
    try {
      // 从数据库获取所有活跃角色
      const allRoles = await this.roleDAO.findAllActive();
      const apiPermissionsSet = new Set<string>();
      const routePermissionsSet = new Set<string>();
      
      allRoles.forEach(role => {
        if (role.apiPermissions && Array.isArray(role.apiPermissions)) {
          role.apiPermissions.forEach(permission => {
            apiPermissionsSet.add(permission);
          });
        }
        
        // 收集路由权限
        if (role.routePermissions && Array.isArray(role.routePermissions)) {
          role.routePermissions.forEach(route => {
            routePermissionsSet.add(route);
          });
        }
      });
      
      // 转换为数组并排序
      const apiPermissions = Array.from(apiPermissionsSet).sort();
      const routePermissions = Array.from(routePermissionsSet).sort();

      return {
        apiPermissions,
        routePermissions,
        summary: {
          totalApiPermissions: apiPermissions.length,
          totalRoutePermissions: routePermissions.length,
          totalRoles: allRoles.length
        }
      };
    } catch (error) {
      throw new RegistrationError(`获取权限列表失败: ${error.message}`);
    }
  }
} 