import { get } from 'lodash';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';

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

@Injectable()
export class RoleService {
  constructor(
    private readonly roleDAO: RoleDAO
  ) {}

  // 创建角色
  async create(body: RoleModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const { roleName, roleCode, description, apiPermissions, routePermissions, status } = body;

      // 检查角色代码是否已存在
      const existingRoleCode = await this.roleDAO.checkRoleCodeExists(roleCode);
      if (existingRoleCode) {
        throw new RegistrationError('角色代码已存在');
      }

      const roleData = {
        // id 将由 DAO 自动生成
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
      return result;
    } catch (error) {
      return error;
    }
  }

  // 根据 ID 获取角色
  async getById(body: GetRoleByIdModel, request: Request): Promise<any> {
    try {
      const { id } = body;
      
      const result = await this.roleDAO.findById(id);
      if (!result) {
        throw new RegistrationError('角色不存在');
      }
      
      return result;
    } catch (error) {
      return error;
    }
  }

  // 分页查询角色
  async query(body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      
      // 管理员可以查看所有角色，普通用户只能查看自己创建的
      const queryParams = role === 'admin' ? body : { ...body, uid };
      
      const result = await this.roleDAO.query(queryParams);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 更新角色
  async updateById(body: RoleUpdateModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id, roleCode, ...otherUpdateData } = body;

      // 检查角色是否存在
      const existingRole = await this.roleDAO.findById(id);
      if (!existingRole) {
        throw new RegistrationError('角色不存在');
      }

      // 构建更新数据
      const updateData: any = { ...otherUpdateData };

      // 如果更新角色代码，检查是否已存在
      if (roleCode && roleCode !== existingRole.roleCode) {
        const existingRoleCode = await this.roleDAO.checkRoleCodeExists(roleCode, id);
        if (existingRoleCode) {
          throw new RegistrationError('角色代码已存在');
        }
        updateData.roleCode = roleCode;
      }

      const result = await this.roleDAO.updateById(id, updateData);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 删除角色
  async deleteById(body: DeleteRoleModel, request: Request): Promise<any> {
    try {
      const { id } = body;

      // 检查角色是否存在
      const existingRole = await this.roleDAO.findById(id);
      if (!existingRole) {
        throw new RegistrationError('角色不存在');
      }

      const result = await this.roleDAO.deleteById(id);
      if (!result) {
        throw new RegistrationError('删除角色失败');
      }

      return { message: '角色删除成功', id };
    } catch (error) {
      return error;
    }
  }

  // 批量删除角色
  async batchDelete(body: BatchDeleteRoleModel, request: Request): Promise<any> {
    try {
      const { ids } = body;

      const deletedCount = await this.roleDAO.batchDelete(ids);
      
      return { 
        message: `成功删除 ${deletedCount} 个角色`,
        deletedCount,
        requestedCount: ids.length 
      };
    } catch (error) {
      return error;
    }
  }

  // 获取所有活跃角色
  async getAllActive(request: Request): Promise<any> {
    try {
      const result = await this.roleDAO.findAllActive();
      return result;
    } catch (error) {
      return error;
    }
  }

  // 根据角色代码获取角色
  async getByRoleCode(roleCode: string, request: Request): Promise<any> {
    try {
      const result = await this.roleDAO.findByRoleCode(roleCode);
      if (!result) {
        throw new RegistrationError('角色不存在');
      }
      
      return result;
    } catch (error) {
      return error;
    }
  }
} 