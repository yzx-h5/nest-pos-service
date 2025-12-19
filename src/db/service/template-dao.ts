import { Injectable, Logger } from '@nestjs/common';
import { FilterQuery, Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { TemplateModel } from '@/domain/template';
import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo';

@Injectable()
export class TemplateDAO {
  private readonly logger = new Logger(TemplateDAO.name);

  constructor(
    @InjectModel('Template') private readonly templateModel: Model<TemplateModel>
  ) {}

  /**
   * 生成下一个递增 ID
   */
  private async generateNextId(): Promise<string> {
    const lastTemplate = await this.templateModel
      .findOne({}, { id: 1 })
      .sort({ id: -1 })
      .exec();

    if (!lastTemplate || !lastTemplate.id) {
      return 'template_001';
    }

    const lastIdNumber = parseInt(lastTemplate.id.replace('template_', ''));
    const nextIdNumber = lastIdNumber + 1;
    return `template_${nextIdNumber.toString().padStart(3, '0')}`;
  }

  /**
   * 创建模板
   */
  async create(params: Partial<TemplateModel> & { templateData?: string | unknown[] }): Promise<TemplateModel> {
    let result: TemplateModel;
    await execDAOCommand(
      async () => {
        if (!params.id) {
          params.id = await this.generateNextId();
        }
        if (typeof params.templateData !== 'string') {
          params.templateData = JSON.stringify(params.templateData);
        }

        params.createdTime = new Date();
        params.updateTime = new Date();

        const newTemplate = new this.templateModel(params);
        result = await newTemplate.save();
      },
      '',
      this.templateModel,
      true,
    );
    
    this.logger.log(`创建模板成功: ${result.id}`);
    return result;
  }

  /**
   * 根据 ID 查询模板
   */
  async findById(id: string): Promise<TemplateModel | null> {
    let result: TemplateModel | null;
    await execDAOCommand(
      async () => {
        result = await this.templateModel
          .findOne({ id })
          .populate('uid', 'username email realName')
          .exec();
      },
      '',
      this.templateModel,
    );
    return result;
  }

  /**
   * 更新模板
   */
  async update(params: Partial<TemplateModel> & { id: string; templateData?: string | unknown[] }): Promise<TemplateModel | null> {
    const { id, ...updateData } = params;
    if (updateData.templateData && typeof updateData.templateData !== 'string') {
      updateData.templateData = JSON.stringify(updateData.templateData);
    }
    updateData.updateTime = new Date();
    let result: any;
    await execDAOCommand(
      async () => {
        result = await this.templateModel
          .findOneAndUpdate(
            { id },
            { $set: updateData },
            { new: true }
          )
          .populate('uid', 'username email realName')
          .exec();
      },
      '',
      this.templateModel,
      true,
    );

    if (result) {
      this.logger.log(`更新模板成功: ${id}`);
    }
    return result as unknown as TemplateModel | null;
  }

  /**
   * 删除模板
   */
  async deleteById(id: string): Promise<TemplateModel | null> {
    let result: any;
    await execDAOCommand(
      async () => {
        result = await this.templateModel
          .findOneAndDelete({ id })
          .exec();
      },
      '',
      this.templateModel,
      true,
    );

    if (result) {
      this.logger.log(`删除模板成功: ${id}`);
    }
    return result as unknown as TemplateModel | null;
  }

  /**
   * 批量删除模板
   */
  async batchDelete(ids: string[]): Promise<number> {
    let deleted = 0;
    await execDAOCommand(
      async () => {
        const result = await this.templateModel
          .deleteMany({ id: { $in: ids } })
          .exec();

        deleted = result.deletedCount || 0;
      },
      '',
      this.templateModel,
      true,
    );

    this.logger.log(`批量删除模板成功: ${deleted} 个`);
    return deleted;
  }

  /**
   * 查询模板列表(分页)
   */
  async query(params: {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    [key: string]: unknown;
  }): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: TemplateModel[];
  }> {
    const { 
      page = 1, 
      pageSize = 10, 
      sortBy = 'createdTime', 
      sortOrder = 'desc',
      ...filters 
    } = params;
    const query: FilterQuery<TemplateModel> = buildRegexFilters(filters) as FilterQuery<TemplateModel>;
    if (query.uid && typeof query.uid === 'string') {
      query.uid = new Types.ObjectId(query.uid);
    }

    let total = 0;
    let records: TemplateModel[] = [];
    await execDAOCommand(
      async () => {
        total = await this.templateModel.countDocuments(query).exec();

        records = await this.templateModel
          .find(query)
          .populate('uid', 'username email realName')
          .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .exec();
      },
      '',
      this.templateModel,
    );

    return {
      total,
      page,
      pageSize,
      records,
    };
  }

  /**
   * 根据用户ID查询模板
   */
  async findByUserId(userId: string, filters: Record<string, unknown> = {}): Promise<TemplateModel[]> {
    const query: FilterQuery<TemplateModel> = {
      uid: new Types.ObjectId(userId),
      ...(buildRegexFilters(filters) as FilterQuery<TemplateModel>),
    };

    let records: TemplateModel[] = [];
    await execDAOCommand(
      async () => {
        records = await this.templateModel
          .find(query)
          .sort({ createdTime: -1 })
          .exec();
      },
      '',
      this.templateModel,
    );

    return records;
  }

  /**
   * 查询所有模板(管理员)
   */
  async findAll(filters: Record<string, unknown> = {}): Promise<TemplateModel[]> {
    const query: FilterQuery<TemplateModel> = buildRegexFilters(filters) as FilterQuery<TemplateModel>;

    let records: TemplateModel[] = [];
    await execDAOCommand(
      async () => {
        records = await this.templateModel
          .find(query)
          .populate('uid', 'username email realName')
          .sort({ createdTime: -1 })
          .exec();
      },
      '',
      this.templateModel,
    );

    return records;
  }

  /**
   * 克隆模板
   */
  async clone(id: string, newTemplateName: string, userId: string): Promise<TemplateModel> {
    let result: TemplateModel;
    await execDAOCommand(
      async () => {
        const original = await this.findById(id);
        if (!original) {
          throw new Error('模板不存在');
        }

        const newId = await this.generateNextId();

        const cloneData = {
          id: newId,
          uid: new Types.ObjectId(userId),
          templateName: newTemplateName || `${original.templateName} (副本)`,
          templateData: original.templateData,
          routeId: original.routeId,
          componentId: original.componentId,
          parentId: original.parentId,
          channel: original.channel,
          version: original.version,
          effectiveDate: original.effectiveDate,
          expiryDate: original.expiryDate,
          status: original.status,
          createdTime: new Date(),
          updateTime: new Date(),
        };

        const newTemplate = new this.templateModel(cloneData);
        result = await newTemplate.save();
      },
      '',
      this.templateModel,
      true,
    );

    this.logger.log(`克隆模板成功: ${id} -> ${result.id}`);
    return result;
  }

  /**
   * 统计用户模板数量
   */
  async countByUserId(userId: string): Promise<number> {
    let count = 0;
    await execDAOCommand(
      async () => {
        count = await this.templateModel
          .countDocuments({ uid: new Types.ObjectId(userId) })
          .exec();
      },
      '',
      this.templateModel,
    );
    return count;
  }

  /**
   * 检查模板名称是否存在(同一用户下)
   */
  async checkNameExists(userId: string, templateName: string, excludeId?: string): Promise<boolean> {
    const query: Record<string, unknown> = {
      uid: new Types.ObjectId(userId),
      templateName,
    };

    if (excludeId) {
      query.id = { $ne: excludeId };
    }

    let existing: TemplateModel | null;
    await execDAOCommand(
      async () => {
        existing = await this.templateModel.findOne(query).exec();
      },
      '',
      this.templateModel,
    );
    return !!existing;
  }
}

