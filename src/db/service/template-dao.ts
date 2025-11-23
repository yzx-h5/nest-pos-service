import { Injectable, Logger } from '@nestjs/common';
import { FilterQuery, Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { TemplateModel } from '@/domain/template';
import { buildRegexFilters } from '@/utils/common';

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
    try {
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
    } catch (error) {
      return 'template_001';
    }
  }

  /**
   * 创建模板
   */
  async create(params: Partial<TemplateModel> & { templateData?: string | unknown[] }): Promise<TemplateModel> {
    try {
      if (!params.id) {
        params.id = await this.generateNextId();
      }
      if (typeof params.templateData !== 'string') {
        params.templateData = JSON.stringify(params.templateData);
      }

      params.createdTime = new Date();
      params.updateTime = new Date();

      const newTemplate = new this.templateModel(params);
      const result = await newTemplate.save();
      
      this.logger.log(`创建模板成功: ${result.id}`);
      return result;
    } catch (error) {
      this.logger.error(`创建模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 根据 ID 查询模板
   */
  async findById(id: string): Promise<TemplateModel | null> {
    try {
      const result = await this.templateModel
        .findOne({ id })
        .populate('uid', 'username email realName')
        .exec();
      return result;
    } catch (error) {
      this.logger.error(`查询模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 更新模板
   */
  async update(params: Partial<TemplateModel> & { id: string; templateData?: string | unknown[] }): Promise<TemplateModel | null> {
    try {
      const { id, ...updateData } = params;

      // 如果 templateData 是对象数组,转换为 JSON 字符串
      if (updateData.templateData && typeof updateData.templateData !== 'string') {
        updateData.templateData = JSON.stringify(updateData.templateData);
      }

      updateData.updateTime = new Date();

      const result = await this.templateModel
        .findOneAndUpdate(
          { id },
          { $set: updateData },
          { new: true }
        )
        .populate('uid', 'username email realName')
        .exec();

      if (result) {
        this.logger.log(`更新模板成功: ${id}`);
      }
      return result as unknown as TemplateModel | null;
    } catch (error) {
      this.logger.error(`更新模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 删除模板
   */
  async deleteById(id: string): Promise<TemplateModel | null> {
    try {
      const result = await this.templateModel
        .findOneAndDelete({ id })
        .exec();

      if (result) {
        this.logger.log(`删除模板成功: ${id}`);
      }
      return result as unknown as TemplateModel | null;
    } catch (error) {
      this.logger.error(`删除模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 批量删除模板
   */
  async batchDelete(ids: string[]): Promise<number> {
    try {
      const result = await this.templateModel
        .deleteMany({ id: { $in: ids } })
        .exec();

      this.logger.log(`批量删除模板成功: ${result.deletedCount} 个`);
      return result.deletedCount || 0;
    } catch (error) {
      this.logger.error(`批量删除模板失败: ${error.message}`);
      throw error;
    }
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
    try {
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
      const total = await this.templateModel.countDocuments(query).exec();

      // 分页查询
      const records = await this.templateModel
        .find(query)
        .populate('uid', 'username email realName')
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .exec();

      return {
        total,
        page,
        pageSize,
        records,
      };
    } catch (error) {
      this.logger.error(`查询模板列表失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 根据用户ID查询模板
   */
  async findByUserId(userId: string, filters: Record<string, unknown> = {}): Promise<TemplateModel[]> {
    try {
      const query: FilterQuery<TemplateModel> = {
        uid: new Types.ObjectId(userId),
        ...(buildRegexFilters(filters) as FilterQuery<TemplateModel>),
      };

      const records = await this.templateModel
        .find(query)
        .sort({ createdTime: -1 })
        .exec();

      return records;
    } catch (error) {
      this.logger.error(`根据用户ID查询模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 查询所有模板(管理员)
   */
  async findAll(filters: Record<string, unknown> = {}): Promise<TemplateModel[]> {
    try {
      const query: FilterQuery<TemplateModel> = buildRegexFilters(filters) as FilterQuery<TemplateModel>;

      const records = await this.templateModel
        .find(query)
        .populate('uid', 'username email realName')
        .sort({ createdTime: -1 })
        .exec();

      return records;
    } catch (error) {
      this.logger.error(`查询所有模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 克隆模板
   */
  async clone(id: string, newTemplateName: string, userId: string): Promise<TemplateModel> {
    try {
      // 查找原模板
      const original = await this.findById(id);
      if (!original) {
        throw new Error('模板不存在');
      }

      // 生成新ID
      const newId = await this.generateNextId();

      // 创建克隆模板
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
      const result = await newTemplate.save();

      this.logger.log(`克隆模板成功: ${id} -> ${newId}`);
      return result;
    } catch (error) {
      this.logger.error(`克隆模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 统计用户模板数量
   */
  async countByUserId(userId: string): Promise<number> {
    try {
      const count = await this.templateModel
        .countDocuments({ uid: new Types.ObjectId(userId) })
        .exec();
      return count;
    } catch (error) {
      this.logger.error(`统计用户模板数量失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 检查模板名称是否存在(同一用户下)
   */
  async checkNameExists(userId: string, templateName: string, excludeId?: string): Promise<boolean> {
    try {
      const query: Record<string, unknown> = {
        uid: new Types.ObjectId(userId),
        templateName,
      };

      if (excludeId) {
        query.id = { $ne: excludeId };
      }

      const existing = await this.templateModel.findOne(query).exec();
      return !!existing;
    } catch (error) {
      this.logger.error(`检查模板名称失败: ${error.message}`);
      throw error;
    }
  }
}

