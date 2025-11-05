import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { get } from 'lodash';

import { RegistrationError } from '@/error/common.error';
import { ApiModel } from '@/domain/api';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';

@Injectable()
export class ApiDAO {
  constructor(
    @InjectModel('Api') private readonly apiModel: Model<ApiModel>
  ) {}

  // 创建 API
  async create(params: any): Promise<any> {
    try {
      if (!params.id) {
        params.id = await this.generateNextId();
      }
      
      const newApi = new this.apiModel(params);
      const result = await newApi.save();
      return result;
    } catch (error) {
      throw error;
    }
  }

  // 生成下一个递增的 ID
  private async generateNextId(): Promise<string> {
    try {
      // 查找最大的 ID
      const lastApi = await this.apiModel
        .findOne()
        .sort({ id: -1 }) // 按 id 降序排序
        .exec();

      if (!lastApi) {
        return 'api_001';
      }

      // 解析最后一个 ID 的数字部分
      const lastId = lastApi.id;
      const match = lastId.match(/^api_(\d+)$/);
      
      if (match) {
        // 如果是 api_xxx 格式，递增数字部分
        const lastNumber = parseInt(match[1], 10);
        const nextNumber = lastNumber + 1;
        return `api_${nextNumber.toString().padStart(3, '0')}`;
      } else {
        // 如果格式不匹配，查找所有以 api_ 开头的记录
        const apiRecords = await this.apiModel
          .find({ id: /^api_\d+$/ })
          .sort({ id: -1 })
          .exec();
        
        if (apiRecords.length === 0) {
          return 'api_001';
        }

        // 找到最大的数字
        let maxNumber = 0;
        for (const record of apiRecords) {
          const numberMatch = record.id.match(/^api_(\d+)$/);
          if (numberMatch) {
            const number = parseInt(numberMatch[1], 10);
            if (number > maxNumber) {
              maxNumber = number;
            }
          }
        }
        
        return `api_${(maxNumber + 1).toString().padStart(3, '0')}`;
      }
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
    page: number;
    pageSize: number;
    records: ApiModel[];
    filters: object;
  }> {
    try {
      const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
      
      // 创建过滤条件副本进行处理
      const processedFilters: any = { ...filters };
      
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
      const filterConditions: any = buildRegexFilters(processedFilters);
      if (uid) {
        filterConditions.uid = uid;
      }

      const [total, records] = await Promise.all([
        this.apiModel.countDocuments(filterConditions),
        this.apiModel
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
      if (role === 'admin') {
        return true;
      }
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

  // 获取 API 总数
  async count(): Promise<number> {
    try {
      return await this.apiModel.countDocuments().exec();
    } catch (error) {
      throw error;
    }
  }

  // 获取所有生效的 API（不分页，不关联用户）
  async findAll(): Promise<ApiModel[]> {
    try {
      const records = await this.apiModel
        .find({ status: 'active' })
        .exec();
      
      return records;
    } catch (error) {
      throw error;
    }
  }
} 