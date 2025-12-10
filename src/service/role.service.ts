import { get } from 'lodash';
import { Request } from 'express';
import { Injectable, Logger } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { 
  RoleModel, 
  RoleUpdateModel, 
  GetRoleByIdModel, 
  DeleteRoleModel, 
  BatchDeleteRoleModel
} from '@/joi-validation/model/role';
import { QueryTableModel } from '@/joi-validation/model';
import { RoleDAO } from '@/db/service/role-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { ApiDAO } from '@/db/service/api-dao';
import {
  CreateRoleResponse,
  GetRoleResponse,
  QueryRoleResponse,
  UpdateRoleResponse,
  DeleteRoleResponse,
  BatchDeleteRoleResponse,
  GetAllActiveRolesResponse,
  GetRolePermissionsAndRouteTreeResponse,
  GetAllPermissionsAndRouteTreeResponse,
  RouteTreeNode,
  RoleUpdateData,
} from '@/domain/role';
import { MenuItemModel } from '@/domain/menu';

@Injectable()
export class RoleService {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    private readonly roleDAO: RoleDAO,
    private readonly menuItemDAO: MenuItemDAO,
    private readonly apiDAO: ApiDAO
  ) {}

  // 创建角色
  async create(body: RoleModel, request: Request): Promise<CreateRoleResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { roleName, roleCode, description, apiPermissions, routePermissions, status } = body;
      const existingRoleCode = await this.roleDAO.checkRoleCodeExists(roleCode);
      if (existingRoleCode) {
        throw new RegistrationError('角色代码已存在');
      }

      const roleData = {
        roleName,
        roleCode,
        description,
        apiPermissions: apiPermissions || [],
        routePermissions: routePermissions || [],
        status: status || 'active',
        uid,
        createdTime: new Date(),
        updateTime: new Date(),
      };

      const result = await this.roleDAO.create(roleData);
      return { role: result };
    } catch (error) {
      return error;
    }
  }

  // 根据 ID 获取角色
  async getById(body: GetRoleByIdModel, request: Request): Promise<GetRoleResponse> {
    try {
      const { id } = body;
      
      const result = await this.roleDAO.findById(id);
      if (!result) {
        throw new RegistrationError('角色不存在');
      }
      
      return { role: result };
    } catch (error) {
      return error;
    }
  }

  // 分页查询角色
  async query(body: QueryTableModel, request: Request): Promise<QueryRoleResponse> {
    try {
      const result = await this.roleDAO.query(body);
      return {
        ...result,
        filters: result.filters || {},
      };
    } catch (error) {
      return error;
    }
  }

  // 更新角色
  async updateById(body: RoleUpdateModel, request: Request): Promise<UpdateRoleResponse> {
    try {
      const { id, roleCode, ...otherUpdateData } = body;
      const existingRole = await this.roleDAO.findById(id);
      if (!existingRole) {
        throw new RegistrationError('角色不存在');
      }
      const updateData: RoleUpdateData = { ...otherUpdateData };
      if (roleCode && roleCode !== existingRole.roleCode) {
        const existingRoleCode = await this.roleDAO.checkRoleCodeExists(roleCode, id);
        if (existingRoleCode) {
          throw new RegistrationError('角色代码已存在');
        }
        updateData.roleCode = roleCode;
      }

      const result = await this.roleDAO.updateById(id, updateData);
      return { role: result };
    } catch (error) {
      return error;
    }
  }

  // 删除角色
  async deleteById(body: DeleteRoleModel, request: Request): Promise<DeleteRoleResponse> {
    try {
      const { id } = body;
      const existingRole = await this.roleDAO.findById(id);
      if (!existingRole) {
        throw new RegistrationError('角色不存在');
      }

      const result = await this.roleDAO.deleteById(id);
      if (!result) {
        throw new RegistrationError('删除角色失败');
      }

      return { id };
    } catch (error) {
      return error;
    }
  }

  // 批量删除角色
  async batchDelete(body: BatchDeleteRoleModel, request: Request): Promise<BatchDeleteRoleResponse> {
    try {
      const { ids } = body;

      const deletedCount = await this.roleDAO.batchDelete(ids);
      
      return { 
        deletedCount,
        requestedCount: ids.length 
      };
    } catch (error) {
      return error;
    }
  }

  // 获取所有活跃角色
  async getAllActive(request: Request): Promise<GetAllActiveRolesResponse> {
    try {
      const result = await this.roleDAO.findAllActive();
      return { roles: result };
    } catch (error) {
      return error;
    }
  }

  // 根据角色代码获取角色
  async getByRoleCode(roleCode: string, request: Request): Promise<GetRoleResponse> {
    try {
      const result = await this.roleDAO.findByRoleCode(roleCode);
      if (!result) {
        throw new RegistrationError('角色不存在');
      }
      
      return { role: result };
    } catch (error) {
      return error;
    }
  }

  // 根据角色ID获取路由树和API权限
  async getRolePermissionsAndRouteTree(body: GetRoleByIdModel, request: Request): Promise<GetRolePermissionsAndRouteTreeResponse> {
    try {
      const { id } = body;
      const role = await this.roleDAO.findById(id);
      if (!role) {
        throw new RegistrationError('角色不存在');
      }

      this.logger.log(`获取角色 ${role.roleName} (${id}) 的权限和路由树`);
      const apiPermissions = role.apiPermissions || [];
      const routePermissions = role.routePermissions || [];
      const isAdmin = role.roleCode === 'SUPER_ADMIN' || role.roleCode === 'ADMIN';
      const allMenus = await this.menuItemDAO.findAll();
      const activeMenus = allMenus.filter(menu => menu.isActive);

      let routeTree: RouteTreeNode[] = [];
      if (isAdmin) {
        routeTree = this.buildRouteTree(activeMenus);
      } else if (routePermissions.length > 0) {
        const allowedMenus = this.filterMenusByPermissions(activeMenus, routePermissions);
        routeTree = this.buildRouteTree(allowedMenus);
      }

      return {
        roleId: role.id,
        roleName: role.roleName,
        roleCode: role.roleCode,
        apiPermissions,
        routePermissions,
        routeTree,
        summary: {
          totalApiPermissions: apiPermissions.length,
          totalRoutePermissions: routePermissions.length,
          totalRoutes: routeTree.length,
        },
      };
    } catch (error) {
      this.logger.error(`获取角色权限和路由树失败: ${error.message}`);
      return error;
    }
  }

  /**
   * 根据路由权限筛选菜单，并自动包含必要的父菜单
   */
  private filterMenusByPermissions(menus: MenuItemModel[], routePermissions: string[]): MenuItemModel[] {
    const directlyAllowedMenus = menus.filter(menu => {
      return routePermissions.includes(menu.path);
    });
    const allowedMenuIds = new Set(directlyAllowedMenus.map(menu => menu.id));
    const menuMap = new Map(menus.map(menu => [menu.id, menu]));
    directlyAllowedMenus.forEach(menu => {
      let currentParentId = menu.parentId;
      while (currentParentId) {
        if (!allowedMenuIds.has(currentParentId)) {
          const parentMenu = menuMap.get(currentParentId);
          if (parentMenu) {
            allowedMenuIds.add(currentParentId);
          }
        }
        const parentMenu = menuMap.get(currentParentId);
        currentParentId = parentMenu?.parentId;
      }
    });
    const finalAllowedMenus = Array.from(allowedMenuIds)
      .map(id => menuMap.get(id))
      .filter(Boolean);
    
    return finalAllowedMenus;
  }

  /**
   * 构建路由树
   */
  private buildRouteTree(menuItems: MenuItemModel[]): RouteTreeNode[] {
    const menuMap = new Map<string, RouteTreeNode>();
    const rootMenus: RouteTreeNode[] = [];
    const filteredMenuItems = menuItems.filter(item => {
      const hasValidLevel = item.level !== null && item.level !== undefined && item.level !== 0;
      const hasValidOrder = item.order !== null && item.order !== undefined && item.order !== 0;
      return hasValidLevel && hasValidOrder;
    });

    // 第一步：创建菜单映射
    filteredMenuItems.forEach(item => {
      menuMap.set(item.id, {
        id: item.id,
        title: item.title,
        path: item.path,
        componentPath: item.componentPath,
        icon: item.icon,
        parentId: item.parentId,
        level: item.level,
        order: item.order,
        children: [],
      });
    });

    // 第二步：构建父子关系
    filteredMenuItems.forEach(item => {
      const menuItem = menuMap.get(item.id);
      if (!item.parentId) {
        rootMenus.push(menuItem);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          parent.children.push(menuItem);
        } else {
          this.logger.warn(`警告: 菜单 ${item.title} (${item.path}) 的父级 ${item.parentId} 不存在`);
        }
      }
    });

    // 第三步：排序
    const sortMenus = (menus: RouteTreeNode[]) => {
      menus.sort((a, b) => (a.order || 0) - (b.order || 0));
      menus.forEach(menu => {
        if (menu.children && menu.children.length > 0) {
          sortMenus(menu.children);
        }
      });
    };

    sortMenus(rootMenus);
    return rootMenus;
  }

  // 获取所有API权限和完整路由树
  async getAllPermissionsAndRouteTree(request: Request): Promise<GetAllPermissionsAndRouteTreeResponse> {
    try {
      const allApis = await this.apiDAO.findAll();
      const allApiPermissions = allApis.map(api => api.key);
      const allMenus = await this.menuItemDAO.findAll();
      const activeMenus = allMenus.filter(menu => menu.isActive);
      const routeTree = this.buildRouteTree(activeMenus);
      const allRoutePermissions = activeMenus.map(menu => menu.path);
      return {
        apiPermissions: allApiPermissions,
        routePermissions: allRoutePermissions,
        routeTree,
        summary: {
          totalApiPermissions: allApiPermissions.length,
          totalRoutePermissions: allRoutePermissions.length,
          totalRoutes: routeTree.length,
          totalActiveMenus: activeMenus.length,
        },
      };
    } catch (error) {
      this.logger.error(`获取所有权限和路由树失败: ${error.message}`);
      return error;
    }
  }
} 