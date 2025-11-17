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
import {
  CreateApiResponse,
  GetApiResponse,
  QueryApiResponse,
  UpdateApiResponse,
  DeleteApiResponse,
  BatchDeleteApiResponse,
  FindAllApiResponse,
} from '@/domain/api';

@Injectable()
export class ApiService {
  constructor(
    private readonly apiDAO: ApiDAO
  ) {}

  // 创建 API
  async create(body: ApiModel, request: Request): Promise<CreateApiResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { key, value, method, status = 'active' } = body;

      // 检查 key 是否已存在
      const existingKey = await this.apiDAO.checkKeyExists(key);
      if (existingKey) {
        throw new RegistrationError('API key already exists');
      }

      const apiData = {
        // id 将由 DAO 自动生成
        key,
        value,
        method,
        status,
        uid,
        createdTime: new Date(),
        updateTime: new Date(),
      };

      const result = await this.apiDAO.create(apiData);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 根据 ID 获取 API
  async findOne(body: GetApiByIdModel, request: Request): Promise<GetApiResponse> {
    try {
      const { id } = body;
      const result = await this.apiDAO.findById(id);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 分页查询 API
  async query(body: QueryTableModel, request: Request): Promise<QueryApiResponse> {
    try {
      // 所有用户都看到相同的 API 列表
      const result = await this.apiDAO.query(body);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 更新 API
  async update(body: ApiUpdateModel, request: Request): Promise<UpdateApiResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { id, key, value, method, status } = body;

      // 验证用户权限
      await this.apiDAO.verifyIdentity({ id, uid, role });

      // 如果要更新 key，检查新的 key 是否已存在
      if (key) {
        const existingKey = await this.apiDAO.checkKeyExists(key, id);
        if (existingKey) {
          throw new RegistrationError('API key already exists');
        }
      }

      const updateData: Partial<ApiModel> = {};
      if (key !== undefined) updateData.key = key;
      if (value !== undefined) updateData.value = value;
      if (method !== undefined) updateData.method = method;
      if (status !== undefined) updateData.status = status;

      if (Object.keys(updateData).length === 0) {
        throw new RegistrationError('No valid fields to update');
      }

      const result = await this.apiDAO.updateById(id, updateData);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 删除 API
  async delete(body: DeleteApiModel, request: Request): Promise<DeleteApiResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { id } = body;

      // 验证用户权限
      await this.apiDAO.verifyIdentity({ id, uid, role });

      const result = await this.apiDAO.deleteById(id);
      return { id: result.id };
    } catch (error) {
      throw error;
    }
  }

  // 批量删除 API
  async batchDelete(body: BatchDeleteApiModel, request: Request): Promise<BatchDeleteApiResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { ids } = body;

      // 验证每个 API 的权限
      for (const id of ids) {
        await this.apiDAO.verifyIdentity({ id, uid, role });
      }

      const result = await this.apiDAO.deleteMany(ids);
      return { 
        deletedCount: result.deletedCount
      };
    } catch (error) {
      throw error;
    }
  }

  // 根据 key 查找 API
  async findByKey(key: string): Promise<ApiModel> {
    try {
      const result = await this.apiDAO.findByKey(key);
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 获取所有 API
  async findAll(request: Request): Promise<FindAllApiResponse> {
    try {
      const result = await this.apiDAO.findAll();
      return result;
    } catch (error) {
      throw error;
    }
  }
} 