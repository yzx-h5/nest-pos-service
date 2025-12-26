import { Injectable } from '@nestjs/common';
import { Model, Types, FilterQuery } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { get, isArray } from 'lodash';

import { RegistrationError } from '@/error/common.error';
import { ApiModel } from '@/domain/api';
import { RoleCode } from '@/domain/permissions';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo';
import {
  CreateApiParams,
  UpdateApiParams,
  QueryResult,
} from '../../types/api-dao.types';

@Injectable()
export class ApiDAO {
  constructor(
    @InjectModel('Api') private readonly apiModel: Model<ApiModel>
  ) {}

  async create(params: CreateApiParams): Promise<ApiModel> {
    let result: ApiModel;
    await execDAOCommand(
      async () => {
        if (!params.id) {
          params.id = await this.generateNextId();
        }
        
        const newApi = new this.apiModel(params);
        const saved = await newApi.save();
        result = saved as unknown as ApiModel;
      },
      '',
      this.apiModel,
      true,
    );
    return result;
  }

  private async generateNextId(): Promise<string> {
    const lastApi = await this.apiModel
      .findOne()
      .sort({ id: -1 })
      .exec();

    if (!lastApi) {
      return 'api_001';
    }

    const lastId = lastApi.id;
    const match = lastId.match(/^api_(\d+)$/);
    
    if (match) {
      const lastNumber = parseInt(match[1], 10);
      const nextNumber = lastNumber + 1;
      return `api_${nextNumber.toString().padStart(3, '0')}`;
    } else {
      const apiRecords = await this.apiModel
        .find({ id: /^api_\d+$/ })
        .sort({ id: -1 })
        .exec();
      
      if (apiRecords.length === 0) {
        return 'api_001';
      }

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
  }

  async findById(id: string): Promise<ApiModel> {
    let result: ApiModel | null;
    await execDAOCommand(
      async () => {
        result = await this.apiModel.findOne({ id }).exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
    );
    if (!result) {
      throw new RegistrationError('API not found');
    }
    return result;
  }

  async findByKey(key: string): Promise<ApiModel | null> {
    let result: ApiModel | null;
    await execDAOCommand(
      async () => {
        result = await this.apiModel.findOne({ key }).exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
    );
    return result;
  }

  async query(params: QueryTableModel & { uid?: string }): Promise<QueryResult> {
    const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
    
    const processedFilters: Record<string, unknown> = { ...filters };
    
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id'] as string);
    }
    if (get(processedFilters, 'uid')) {
      processedFilters['uid'] = new Types.ObjectId(processedFilters['uid'] as string);
    }
    
    const validPage = Math.max(1, Math.floor(page));
    const validPageSize = Math.max(1, Math.floor(pageSize));
    const skip = (validPage - 1) * validPageSize;
    const filterConditions: FilterQuery<ApiModel> = buildRegexFilters(processedFilters) as FilterQuery<ApiModel>;
    if (uid) {
      (filterConditions as Record<string, unknown>).uid = uid;
    }

    let total = 0;
    let records: ApiModel[] = [];
    await execDAOCommand(
      async () => {
        [total, records] = await Promise.all([
          this.apiModel.countDocuments(filterConditions),
          this.apiModel
            .find(filterConditions)
            .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
            .skip(skip)
            .limit(validPageSize)
            .populate('uid', 'username email')
            .exec() as unknown as Promise<ApiModel[]>,
        ]);
      },
      '',
      this.apiModel,
    );

    return { total, page: validPage, pageSize: validPageSize, records, filters: filters as Record<string, unknown> };
  }

  async updateById(id: string, updateData: UpdateApiParams): Promise<ApiModel> {
    let result: ApiModel | null;
    await execDAOCommand(
      async () => {
        result = await this.apiModel
          .findOneAndUpdate(
            { id },
            { ...updateData, updateTime: new Date() },
            { new: true }
          )
          .exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
      true,
    );
    
    if (!result) {
      throw new RegistrationError('API not found');
    }
    return result;
  }

  async deleteById(id: string): Promise<ApiModel> {
    let result: ApiModel | null;
    await execDAOCommand(
      async () => {
        result = await this.apiModel.findOneAndDelete({ id }).exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
      true,
    );
    if (!result) {
      throw new RegistrationError('API not found');
    }
    return result;
  }

  async deleteMany(ids: string[]): Promise<{ acknowledged: boolean; deletedCount: number }> {
    let result: { acknowledged: boolean; deletedCount: number };
    await execDAOCommand(
      async () => {
        const res = await this.apiModel.deleteMany({ id: { $in: ids } }).exec();
        result = res as unknown as { acknowledged: boolean; deletedCount: number };
      },
      '',
      this.apiModel,
      true,
    );
    return result;
  }

  async verifyIdentity(params: { id: string; uid: string; role?: string }): Promise<boolean> {
    const { id, uid, role } = params;
    const roles = isArray(role) ? role : [role];
    if (roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) {
      return true;
    }
    let api: ApiModel | null;
    await execDAOCommand(
      async () => {
        api = await this.apiModel.findOne({ id }).exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
    );
    if (!api) {
      throw new RegistrationError('API not found');
    }

    if (api.uid?.toString() !== uid) {
      throw new RegistrationError('Permission denied');
    }

    return true;
  }

  async checkKeyExists(key: string, excludeId?: string): Promise<boolean> {
    const filter: FilterQuery<ApiModel> = { key };
    if (excludeId) {
      (filter as Record<string, unknown>).id = { $ne: excludeId };
    }
    
    let result: ApiModel | null;
    await execDAOCommand(
      async () => {
        result = await this.apiModel.findOne(filter).exec() as unknown as ApiModel | null;
      },
      '',
      this.apiModel,
    );
    return !!result;
  }

  async count(): Promise<number> {
    let total = 0;
    await execDAOCommand(
      async () => {
        total = await this.apiModel.countDocuments().exec();
      },
      '',
      this.apiModel,
    );
    return total;
  }

  async findAll(): Promise<ApiModel[]> {
    let records: ApiModel[] = [];
    await execDAOCommand(
      async () => {
        const res = await this.apiModel
          .find({ status: 'active' })
          .exec();
        records = res as unknown as ApiModel[];
      },
      '',
      this.apiModel,
    );
    
    return records;
  }
} 