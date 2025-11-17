import { Injectable } from '@nestjs/common';
import { Model, Types, FilterQuery } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { get } from 'lodash';

import { RegistrationError } from '@/error/common.error';
import { ApiModel } from '@/domain/api';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';

// 创建 API 的参数类型
type CreateApiParams = Partial<Omit<ApiModel, '_id' | 'createdTime' | 'updateTime'>> & {
  id?: string;
  key: string;
  value: string;
  method: string;
  status?: string;
  uid?: Types.ObjectId | string;
};

// 更新 API 的参数类型
type UpdateApiParams = Partial<Omit<ApiModel, '_id' | 'id' | 'createdTime'>>;

// 查询结果类型
interface QueryResult {
  total: number;
  page: number;
  pageSize: number;
  records: ApiModel[];
  filters: Record<string, unknown>;
}

@Injectable()
export class ApiDAO {
  constructor(
    @InjectModel('Api') private readonly apiModel: Model<ApiModel>
  ) {}

  // 创建 API
  async create(params: CreateApiParams): Promise<ApiModel> {
    try {
      if (!params.id) {
        params.id = await this.generateNextId();
      }
      
      const newApi = new this.apiModel(params);
      const result = await newApi.save();
      return result as unknown as ApiModel;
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
  async findById(id: string): Promise<ApiModel> {
    try {
      const result = await this.apiModel.findOne({ id }).exec();
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result as unknown as ApiModel;
    } catch (error) {
      throw error;
    }
  }

  // 根据 key 查找
  async findByKey(key: string): Promise<ApiModel | null> {
    try {
      const result = await this.apiModel.findOne({ key }).exec();
      return result as unknown as ApiModel;
    } catch (error) {
      throw error;
    }
  }

  // 分页查询
  async query(params: QueryTableModel & { uid?: string }): Promise<QueryResult> {
    try {
      const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
      
      // 创建过滤条件副本进行处理
      const processedFilters: Record<string, unknown> = { ...filters };
      
      // 处理 ObjectId 字段
      if (get(processedFilters, '_id')) {
        processedFilters['_id'] = new Types.ObjectId(processedFilters['_id'] as string);
      }
      if (get(processedFilters, 'uid')) {
        processedFilters['uid'] = new Types.ObjectId(processedFilters['uid'] as string);
      }
      
      // 确保 page 和 pageSize 是有效的正整数
      const validPage = Math.max(1, Math.floor(page));
      const validPageSize = Math.max(1, Math.floor(pageSize));
      const skip = (validPage - 1) * validPageSize;
      const filterConditions: FilterQuery<ApiModel> = buildRegexFilters(processedFilters) as FilterQuery<ApiModel>;
      if (uid) {
        (filterConditions as Record<string, unknown>).uid = uid;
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

      return { total, page: validPage, pageSize: validPageSize, records: records as unknown as ApiModel[], filters: filters as Record<string, unknown> };
    } catch (error) {
      throw error;
    }
  }

  // 更新 API
  async updateById(id: string, updateData: UpdateApiParams): Promise<ApiModel> {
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
      return result as unknown as ApiModel;
    } catch (error) {
      throw error;
    }
  }

  // 删除 API
  async deleteById(id: string): Promise<ApiModel> {
    try {
      const result = await this.apiModel.findOneAndDelete({ id }).exec();
      if (!result) {
        throw new RegistrationError('API not found');
      }
      return result as unknown as ApiModel;
    } catch (error) {
      throw error;
    }
  }

  // 批量删除
  async deleteMany(ids: string[]): Promise<{ acknowledged: boolean; deletedCount: number }> {
    try {
      const result = await this.apiModel.deleteMany({ id: { $in: ids } }).exec();
      return result as unknown as { acknowledged: boolean; deletedCount: number };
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
      const filter: FilterQuery<ApiModel> = { key };
      if (excludeId) {
        (filter as Record<string, unknown>).id = { $ne: excludeId };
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
      
      return records as unknown as ApiModel[];
    } catch (error) {
      throw error;
    }
  }
} 