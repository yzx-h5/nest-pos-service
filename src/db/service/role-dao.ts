// @ts-nocheck
import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { get } from 'lodash';

import { RegistrationError } from '@/error/common.error';
import { RoleModel } from '@/domain/role';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';

@Injectable()
export class RoleDAO {
  constructor(
    @InjectModel('Role') private readonly roleModel: Model<RoleModel>
  ) {}

  // 创建角色
  async create(params: Partial<RoleModel>): Promise<RoleModel> {
    try {
      // 如果没有提供 id，自动生成递增的 id
      if (!params.id) {
        params.id = await this.generateNextId();
      }
      
      const newRole = new this.roleModel(params);
      const result = await newRole.save();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 生成下一个递增 ID
  private async generateNextId(): Promise<string> {
    try {
      const lastRole = await this.roleModel
        .findOne({}, { id: 1 })
        .sort({ id: -1 })
        .exec();

      if (!lastRole || !lastRole.id) {
        return 'role_001';
      }

      // 提取数字部分并递增
      const lastIdNumber = parseInt(lastRole.id.replace('role_', ''));
      const nextIdNumber = lastIdNumber + 1;
      return `role_${nextIdNumber.toString().padStart(3, '0')}`;
    } catch (error) {
      return 'role_001';
    }
  }

  // 检查角色代码是否已存在
  async checkRoleCodeExists(roleCode: string, excludeId?: string): Promise<boolean> {
    try {
      const filter: Record<string, unknown> = { roleCode };
      if (excludeId) {
        filter.id = { $ne: excludeId };
      }
      
      const existingRole = await this.roleModel.findOne(filter);
      return !!existingRole;
    } catch (error) {
      throw error;
    }
  }

  // 根据 ID 获取角色
  async findById(id: string): Promise<RoleModel | null> {
    try {
      const result = await this.roleModel
        .findOne({ id })
        .populate('uid', 'username email')
        .exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 更新角色
  async updateById(id: string, updateData: Partial<RoleModel>): Promise<RoleModel | null> {
    try {
      updateData.updateTime = new Date();
      const result = await this.roleModel
        .findOneAndUpdate(
          { id },
          { $set: updateData },
          { new: true }
        )
        .populate('uid', 'username email')
        .exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 删除角色
  async deleteById(id: string): Promise<boolean> {
    try {
      const result = await this.roleModel.deleteOne({ id });
      return result.deletedCount > 0;
    } catch (error) {
      throw error;
    }
  }

  // 批量删除角色
  async batchDelete(ids: string[]): Promise<number> {
    try {
      const result = await this.roleModel.deleteMany({ id: { $in: ids } });
      return result.deletedCount;
    } catch (error) {
      throw error;
    }
  }

  // 分页查询
  async query(params: QueryTableModel & { uid?: string }): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: RoleModel[];
    filters?: Record<string, unknown>;
  }> {
    try {
      const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
      
      // 创建过滤条件副本进行处理
      const processedFilters: Record<string, unknown> = { ...filters };
      
      // 处理 ObjectId 字段
      if (get(processedFilters, '_id')) {
        processedFilters['_id'] = new Types.ObjectId(processedFilters['_id']);
      }
      if (get(processedFilters, 'uid')) {
        processedFilters['uid'] = new Types.ObjectId(processedFilters['uid']);
      }
      
      // 确保 page 和 pageSize 是有效的正整数
      const validPage = Math.max(1, Math.floor(page));
      const validPageSize = Math.max(1, Math.floor(pageSize));
      const skip = (validPage - 1) * validPageSize;
      
      // 构建过滤条件
      const filterConditions: Record<string, unknown> = buildRegexFilters(processedFilters);
      
      // 如果指定了 uid（用于用户权限控制），添加到过滤条件中
      if (uid) {
        filterConditions.uid = uid;
      }

      const [total, records] = await Promise.all([
        this.roleModel.countDocuments(filterConditions),
        this.roleModel
          .find(filterConditions)
          .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
          .skip(skip)
          .limit(validPageSize)
          .populate('uid', 'username email')
          .exec(),
      ]);

      return { total, page: validPage, pageSize: validPageSize, records, filters };
    } catch (error) {
      throw error;
    }
  }

  // 获取所有活跃角色
  async findAllActive(): Promise<RoleModel[]> {
    try {
      const result = await this.roleModel
        .find({ status: 'active' })
        .sort({ createdTime: -1 })
        .populate('uid', 'username email')
        .exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 根据角色代码获取角色
  async findByRoleCode(roleCode: string): Promise<RoleModel | null> {
    try {
      const result = await this.roleModel
        .findOne({ roleCode })
        .populate('uid', 'username email')
        .exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  async count(): Promise<number> {
    return await this.roleModel.countDocuments().exec();
  }
} 