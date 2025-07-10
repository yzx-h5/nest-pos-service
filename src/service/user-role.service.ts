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

@Injectable()
export class UserRoleService {
  constructor(
    private readonly userRoleDAO: UserRoleDAO,
    private readonly roleDAO: RoleDAO
  ) {}

  // 为用户分配角色
  async assignUserRoles(body: AssignUserRoleModel, request: Request): Promise<any> {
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
  async removeUserRoles(body: RemoveUserRoleModel, request: Request): Promise<any> {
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
  async getUserRoles(body: GetUserRolesModel, request: Request): Promise<any> {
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
  async getRoleUsers(body: GetRoleUsersModel, request: Request): Promise<any> {
    try {
      const { roleId } = body;

      // 检查角色是否存在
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
  async assignRolePermissions(body: AssignRolePermissionsModel, request: Request): Promise<any> {
    try {
      const { roleId, apiPermissions, routePermissions } = body;

      // 检查角色是否存在
      const existingRole = await this.roleDAO.findById(roleId);
      if (!existingRole) {
        throw new RegistrationError('角色不存在');
      }

      // 构建更新数据
      const updateData: any = {};
      if (apiPermissions !== undefined) {
        updateData.apiPermissions = apiPermissions;
      }
      if (routePermissions !== undefined) {
        updateData.routePermissions = routePermissions;
      }

      const result = await this.roleDAO.updateById(roleId, updateData);

      return {
        message: '角色权限分配成功',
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
  async getUserPermissions(userId: string, request: Request): Promise<any> {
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
  async checkUserPermission(userId: string, permission: string, request: Request): Promise<any> {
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
  async updateExpiredRoles(request: Request): Promise<any> {
    try {
      const updatedCount = await this.userRoleDAO.updateExpiredRoles();

      return {
        message: `成功更新 ${updatedCount} 个过期角色`,
        updatedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 移除用户的所有角色
  async removeAllUserRoles(userId: string, request: Request): Promise<any> {
    try {
      const removedCount = await this.userRoleDAO.removeAllUserRoles(userId);

      return {
        message: `成功移除用户的所有角色`,
        removedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 移除角色的所有用户
  async removeAllRoleUsers(roleId: string, request: Request): Promise<any> {
    try {
      const removedCount = await this.userRoleDAO.removeAllRoleUsers(roleId);

      return {
        message: `成功移除角色的所有用户`,
        removedCount
      };
    } catch (error) {
      return error;
    }
  }

  // 获取所有权限列表（用于前端选择）
  async getAllPermissions(request: Request): Promise<any> {
    try {
      // 这里可以从配置文件或数据库获取所有可用权限
      const apiPermissions = [
        'PRODUCT_CREATE',
        'PRODUCT_COLLECT',
        'PRODUCT_CANCEL_COLLECT',
        'PRODUCT_DELETE',
        'PRODUCT_FINDALL',
        'PRODUCT_GETBYID',
        'PRODUCT_UPDATE',
        'USER_ADD_COMPETENCE',
        'USER_CREATE',
        'USER_DELETE',
        'USER_DELETE_COMPETENCE',
        'USER_FINDALL',
        'USER_GETBYID',
        'USER_UPDATE',
        'FILE_DELETE',
        'FILE_GET',
        'FILE_UPLOADDOCUMENT',
        'API_CREATE',
        'API_DELETE',
        'API_FINDALL',
        'API_GETBYID',
        'API_UPDATE',
        'ROLE_CREATE',
        'ROLE_DELETE',
        'ROLE_BATCH_DELETE',
        'ROLE_FINDALL',
        'ROLE_GETBYID',
        'ROLE_UPDATE',
        'MENU_CREATE',
        'MENU_DELETE',
        'MENU_FINDALL',
        'MENU_GETBYID',
        'MENU_UPDATE',
        'OPENAI_COMPLETIONS'
      ];

      const routePermissions = [
        '/dashboard',
        '/products',
        '/products/create',
        '/products/edit',
        '/users',
        '/users/create',
        '/users/edit',
        '/roles',
        '/roles/create',
        '/roles/edit',
        '/files',
        '/settings',
        '/api-config',
        '/menus',
        '/ai-chat'
      ];

      return {
        apiPermissions,
        routePermissions,
        summary: {
          totalApiPermissions: apiPermissions.length,
          totalRoutePermissions: routePermissions.length
        }
      };
    } catch (error) {
      return error;
    }
  }
} 