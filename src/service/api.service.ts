import { get } from 'lodash';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

import { RegistrationError } from '@/error/common.error';
import { 
  ApiModel, 
  ApiUpdateModel, 
  GetApiByIdModel, 
  DeleteApiModel, 
  BatchDeleteApiModel,
  QueryTableModel 
} from '@/joi-validation/model';
import { ApiDAO } from '@/db/service/api-dao';

@Injectable()
export class ApiService {
  constructor(
    private readonly apiDAO: ApiDAO
  ) {}

  // 创建 API
  async create(body: ApiModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id, key, value } = body;

      // 检查 key 是否已存在
      const existingKey = await this.apiDAO.checkKeyExists(key);
      if (existingKey) {
        throw new RegistrationError('API key already exists');
      }

      // 检查 ID 是否已存在
      try {
        await this.apiDAO.findById(id);
        throw new RegistrationError('API ID already exists');
      } catch (error) {
        // ID 不存在，可以创建
        if (error.message !== 'API not found') {
          throw error;
        }
      }

      const apiData = {
        id,
        key,
        value,
        uid,
        createdTime: new Date(),
        updateTime: new Date(),
      };

      const result = await this.apiDAO.create(apiData);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 根据 ID 获取 API
  async findOne(body: GetApiByIdModel, request: Request): Promise<any> {
    try {
      const { id } = body;
      const result = await this.apiDAO.findById(id);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 分页查询 API
  async query(body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      
      // 管理员可以查看所有 API，普通用户只能查看自己的
      const queryParams = role === 'admin' ? body : { ...body, uid };
      
      const result = await this.apiDAO.query(queryParams);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 更新 API
  async update(body: ApiUpdateModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { id, key, value } = body;

      // 验证用户权限
      await this.apiDAO.verifyIdentity({ id, uid, role });

      // 如果要更新 key，检查新的 key 是否已存在
      if (key) {
        const existingKey = await this.apiDAO.checkKeyExists(key, id);
        if (existingKey) {
          throw new RegistrationError('API key already exists');
        }
      }

      const updateData: any = {};
      if (key !== undefined) updateData.key = key;
      if (value !== undefined) updateData.value = value;

      if (Object.keys(updateData).length === 0) {
        throw new RegistrationError('No valid fields to update');
      }

      const result = await this.apiDAO.updateById(id, updateData);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 删除 API
  async delete(body: DeleteApiModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { id } = body;

      // 验证用户权限
      await this.apiDAO.verifyIdentity({ id, uid, role });

      const result = await this.apiDAO.deleteById(id);
      return { success: true, deletedApi: result };
    } catch (error) {
      return error;
    }
  }

  // 批量删除 API
  async batchDelete(body: BatchDeleteApiModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { ids } = body;

      // 验证每个 API 的权限
      for (const id of ids) {
        await this.apiDAO.verifyIdentity({ id, uid, role });
      }

      const result = await this.apiDAO.deleteMany(ids);
      return { 
        success: true, 
        deletedCount: result.deletedCount,
        message: `Successfully deleted ${result.deletedCount} APIs`
      };
    } catch (error) {
      return error;
    }
  }

  // 根据 key 查找 API
  async findByKey(key: string): Promise<any> {
    try {
      const result = await this.apiDAO.findByKey(key);
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result;
    } catch (error) {
      return error;
    }
  }

  // 获取所有 API（管理员功能）
  async findAll(request: Request): Promise<any> {
    try {
      const { role } = get(request, 'user');
      
      if (role !== 'admin') {
        throw new RegistrationError('Permission denied. Admin access required.');
      }

      const queryParams = { page: 1, pageSize: 1000, filters: {}, sortBy: 'createdTime', sortOrder: 'desc' };
      const result = await this.apiDAO.query(queryParams);
      return result;
    } catch (error) {
      return error;
    }
  }
} 