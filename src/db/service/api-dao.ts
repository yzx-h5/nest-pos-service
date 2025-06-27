import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { RegistrationError } from '@/error/common.error';
import { ApiModel } from '@/db/schema/api.scheama';
import { QueryTableModel } from '@/joi-validation/model';

@Injectable()
export class ApiDAO {
  constructor(
    @InjectModel('Api') private readonly apiModel: Model<ApiModel>
  ) {}

  // 创建 API
  async create(params: any): Promise<any> {
    try {
      const newApi = new this.apiModel(params);
      const result = await newApi.save();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 根据 ID 查找
  async findById(id: string): Promise<any> {
    try {
      const result = await this.apiModel.findOne({ id }).exec();
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 根据 key 查找
  async findByKey(key: string): Promise<any> {
    try {
      const result = await this.apiModel.findOne({ key }).exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 分页查询
  async query(params: QueryTableModel & { uid?: string }): Promise<{
    total: number;
    current: number;
    pageSize: number;
    records: ApiModel[];
    totalPage: number;
  }> {
    try {
      const { page = 1, pageSize = 10, uid } = params;
      
      // 确保 page 和 pageSize 是有效的正整数
      const validPage = Math.max(1, Math.floor(page));
      const validPageSize = Math.max(1, Math.floor(pageSize));
      const skip = (validPage - 1) * validPageSize;
      
      let filter: any = {};
      if (uid) {
        filter.uid = uid;
      }

      const [total, records] = await Promise.all([
        this.apiModel.countDocuments(filter),
        this.apiModel
          .find(filter)
          .sort({ createdTime: -1 })
          .skip(skip)
          .limit(validPageSize)
          .populate('uid', 'username email')
          .exec(),
      ]);

      return {
        records,
        total,
        current: validPage,
        pageSize: validPageSize,
        totalPage: Math.ceil(total / validPageSize),
      };
    } catch (error) {
      throw error;
    }
  }

  // 更新 API
  async updateById(id: string, updateData: any): Promise<any> {
    try {
      const result = await this.apiModel
        .findOneAndUpdate(
          { id },
          { ...updateData, updateTime: new Date() },
          { new: true }
        )
        .exec();
      
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 删除 API
  async deleteById(id: string): Promise<any> {
    try {
      const result = await this.apiModel.findOneAndDelete({ id }).exec();
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 批量删除
  async deleteMany(ids: string[]): Promise<any> {
    try {
      const result = await this.apiModel.deleteMany({ id: { $in: ids } }).exec();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 验证用户权限
  async verifyIdentity(params: { id: string; uid: string; role?: string }): Promise<boolean> {
    try {
      const { id, uid, role } = params;
      
      // 管理员可以操作所有 API
      if (role === 'admin') {
        return true;
      }

      // 普通用户只能操作自己创建的 API
      const api = await this.apiModel.findOne({ id }).exec();
      if (!api) {
        throw new RegistrationError('API not found');
      }

      if (api.uid?.toString() !== uid) {
        throw new RegistrationError('Permission denied');
      }

      return true;
    } catch (error) {
      throw error;
    }
  }

  // 检查 key 是否已存在
  async checkKeyExists(key: string, excludeId?: string): Promise<boolean> {
    try {
      let filter: any = { key };
      if (excludeId) {
        filter.id = { $ne: excludeId };
      }
      
      const result = await this.apiModel.findOne(filter).exec();
      return !!result;
    } catch (error) {
      throw error;
    }
  }
} 