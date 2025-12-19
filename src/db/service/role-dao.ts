// @ts-nocheck
import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { get } from 'lodash';

import { RegistrationError } from '@/error/common.error';
import { RoleModel } from '@/domain/role';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo';

@Injectable()
export class RoleDAO {
  constructor(
    @InjectModel('Role') private readonly roleModel: Model<RoleModel>
  ) {}

  async create(params: Partial<RoleModel>): Promise<RoleModel> {
    let result: RoleModel;
    await execDAOCommand(
      async () => {
        if (!params.id) {
          params.id = await this.generateNextId();
        }
        
        const newRole = new this.roleModel(params);
        result = await newRole.save();
      },
      '',
      this.roleModel,
      true,
    );
    return result;
  }

  private async generateNextId(): Promise<string> {
    try {
      const lastRole = await this.roleModel
        .findOne({}, { id: 1 })
        .sort({ id: -1 })
        .exec();

      if (!lastRole || !lastRole.id) {
        return 'role_001';
      }

      const lastIdNumber = parseInt(lastRole.id.replace('role_', ''));
      const nextIdNumber = lastIdNumber + 1;
      return `role_${nextIdNumber.toString().padStart(3, '0')}`;
    } catch (error) {
      return 'role_001';
    }
  }

  async checkRoleCodeExists(roleCode: string, excludeId?: string): Promise<boolean> {
    const filter: Record<string, unknown> = { roleCode };
    if (excludeId) {
      filter.id = { $ne: excludeId };
    }
    
    let existingRole: RoleModel | null;
    await execDAOCommand(
      async () => {
        existingRole = await this.roleModel.findOne(filter).exec();
      },
      '',
      this.roleModel,
    );
    return !!existingRole;
  }

  async findById(id: string): Promise<RoleModel | null> {
    let result: RoleModel | null;
    await execDAOCommand(
      async () => {
        result = await this.roleModel
          .findOne({ id })
          .populate('uid', 'username email')
          .exec();
      },
      '',
      this.roleModel,
    );
    return result;
  }

  async updateById(id: string, updateData: Partial<RoleModel>): Promise<RoleModel | null> {
    let result: RoleModel | null;
    await execDAOCommand(
      async () => {
        updateData.updateTime = new Date();
        result = await this.roleModel
          .findOneAndUpdate(
            { id },
            { $set: updateData },
            { new: true }
          )
          .populate('uid', 'username email')
          .exec();
      },
      '',
      this.roleModel,
      true,
    );
    return result;
  }

  async deleteById(id: string): Promise<boolean> {
    let deleted = 0;
    await execDAOCommand(
      async () => {
        const result = await this.roleModel.deleteOne({ id }).exec();
        deleted = result.deletedCount || 0;
      },
      '',
      this.roleModel,
      true,
    );
    return deleted > 0;
  }

  async batchDelete(ids: string[]): Promise<number> {
    let deleted = 0;
    await execDAOCommand(
      async () => {
        const result = await this.roleModel.deleteMany({ id: { $in: ids } }).exec();
        deleted = result.deletedCount || 0;
      },
      '',
      this.roleModel,
      true,
    );
    return deleted;
  }

  async query(params: QueryTableModel & { uid?: string }): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: RoleModel[];
    filters?: Record<string, unknown>;
  }> {
    const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
    
    const processedFilters: Record<string, unknown> = { ...filters };
    
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id']);
    }
    if (get(processedFilters, 'uid')) {
      processedFilters['uid'] = new Types.ObjectId(processedFilters['uid']);
    }
    
    const validPage = Math.max(1, Math.floor(page));
    const validPageSize = Math.max(1, Math.floor(pageSize));
    const skip = (validPage - 1) * validPageSize;
    
    const filterConditions: Record<string, unknown> = buildRegexFilters(processedFilters);
    
    if (uid) {
      filterConditions.uid = uid;
    }

    let total = 0;
    let records: RoleModel[] = [];
    await execDAOCommand(
      async () => {
        [total, records] = await Promise.all([
          this.roleModel.countDocuments(filterConditions),
          this.roleModel
            .find(filterConditions)
            .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
            .skip(skip)
            .limit(validPageSize)
            .populate('uid', 'username email')
            .exec(),
        ]);
      },
      '',
      this.roleModel,
    );

    return { total, page: validPage, pageSize: validPageSize, records, filters };
  }

  async findAllActive(): Promise<RoleModel[]> {
    let result: RoleModel[] = [];
    await execDAOCommand(
      async () => {
        result = await this.roleModel
          .find({ status: 'active' })
          .sort({ createdTime: -1 })
          .populate('uid', 'username email')
          .exec();
      },
      '',
      this.roleModel,
    );
    return result;
  }

  async findByRoleCode(roleCode: string): Promise<RoleModel | null> {
    let result: RoleModel | null;
    await execDAOCommand(
      async () => {
        result = await this.roleModel
          .findOne({ roleCode })
          .populate('uid', 'username email')
          .exec();
      },
      '',
      this.roleModel,
    );
    return result;
  }

  async count(): Promise<number> {
    let total = 0;
    await execDAOCommand(
      async () => {
        total = await this.roleModel.countDocuments().exec();
      },
      '',
      this.roleModel,
    );
    return total;
  }
} 