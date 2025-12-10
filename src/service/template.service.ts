import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import { get } from 'lodash';
import { Types } from 'mongoose';
import { TemplateDAO } from '@/db/service/template-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { RegistrationError } from '@/error/common.error';
import { TemplateModel } from '@/domain/template';
import { PopulatedUserInfo } from '@/domain/template/template-response.types';
import {
  CreateTemplateModel,
  UpdateTemplateModel,
  GetTemplateModel,
  DeleteTemplateModel,
  BatchDeleteTemplateModel,
  CloneTemplateModel,
  QueryTemplateModel,
} from '@/joi-validation/model/template';
import {
  CreateTemplateResponse,
  GetTemplateResponse,
  UpdateTemplateResponse,
  DeleteTemplateResponse,
  BatchDeleteTemplateResponse,
  CloneTemplateResponse,
  QueryTemplateResponse,
  FindAllTemplateResponse,
  GetTemplateStatsResponse,
} from '@/domain/template/template-response.types';

@Injectable()
export class TemplateService {
  private readonly logger = new Logger(TemplateService.name);

  constructor(
    private readonly templateDAO: TemplateDAO,
    private readonly userRoleDAO: UserRoleDAO,
  ) {}

  /**
   * 从模板的 uid 字段中提取用户 ID 字符串
   */
  private extractUserId(uid: Types.ObjectId | PopulatedUserInfo | unknown): string {
    if (uid instanceof Types.ObjectId) {
      return uid.toString();
    }
    if (typeof uid === 'object' && uid !== null && '_id' in uid) {
      const populatedUid = uid as PopulatedUserInfo;
      return populatedUid._id;
    }
    if (typeof uid === 'string') {
      return uid;
    }
    throw new Error(`无法提取用户 ID: 不支持的 uid 类型 ${typeof uid}`);
  }

  /**
   * 检查用户是否是管理员
   */
  private async isAdmin(userId: string): Promise<boolean> {
    try {
      const userRoles = await this.userRoleDAO.getUserRoles(userId);
      return userRoles.some(userRole =>
        userRole.roleId && typeof userRole.roleId !== 'string' && (
          userRole.roleId.roleCode === 'SUPER_ADMIN' ||
          userRole.roleId.roleCode === 'ADMIN'
        )
      );
    } catch (error) {
      this.logger.error(`检查管理员权限失败: ${error.message}`);
      return false;
    }
  }

  /**
   * 创建模板
   */
  async create(body: CreateTemplateModel, request: Request): Promise<CreateTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const nameExists = await this.templateDAO.checkNameExists(
        uid.toString(),
        body.templateName
      );
      if (nameExists) {
        throw new RegistrationError('模板名称已存在');
      }

      const templateData = {
        ...body,
        uid,
      };

      const result = await this.templateDAO.create(templateData);
      return result;
    } catch (error) {
      this.logger.error(`创建模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取模板详情
   */
  async getById(body: GetTemplateModel, request: Request): Promise<GetTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id } = body;

      const template = await this.templateDAO.findById(id);
      if (!template) {
        throw new NotFoundException('模板不存在');
      }
      const isAdminUser = await this.isAdmin(uid.toString());
      const templateUid = this.extractUserId(template.uid);
      if (!isAdminUser && templateUid !== uid.toString()) {
        throw new RegistrationError('无权访问此模板');
      }

      return template;
    } catch (error) {
      this.logger.error(`获取模板详情失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 更新模板
   */
  async update(body: UpdateTemplateModel, request: Request): Promise<UpdateTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id } = body;

      const template = await this.templateDAO.findById(id);
      if (!template) {
        throw new NotFoundException('模板不存在');
      }

      const templateUid = this.extractUserId(template.uid);
      if (templateUid !== uid.toString()) {
        throw new RegistrationError('无权修改此模板');
      }
      if (body.templateName && body.templateName !== template.templateName) {
        const nameExists = await this.templateDAO.checkNameExists(
          uid.toString(),
          body.templateName,
          id
        );
        if (nameExists) {
          throw new RegistrationError('模板名称已存在');
        }
      }

      const result = await this.templateDAO.update(body);
      return result;
    } catch (error) {
      this.logger.error(`更新模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 删除模板
   */
  async delete(body: DeleteTemplateModel, request: Request): Promise<DeleteTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id } = body;

      const template = await this.templateDAO.findById(id);
      if (!template) {
        throw new NotFoundException('模板不存在');
      }
      const templateUid = this.extractUserId(template.uid);
      if (templateUid !== uid.toString()) {
        throw new RegistrationError('无权删除此模板');
      }

      const result = await this.templateDAO.deleteById(id);
      return result;
    } catch (error) {
      this.logger.error(`删除模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 批量删除模板
   */
  async batchDelete(body: BatchDeleteTemplateModel, request: Request): Promise<BatchDeleteTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { ids } = body;
      for (const id of ids) {
        const template = await this.templateDAO.findById(id);
        if (!template) {
          continue;
        }
        const templateUid = this.extractUserId(template.uid);
        if (templateUid !== uid.toString()) {
          throw new RegistrationError(`无权删除模板: ${id}`);
        }
      }

      const deletedCount = await this.templateDAO.batchDelete(ids);
      return { deletedCount };
    } catch (error) {
      this.logger.error(`批量删除模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 克隆模板
   */
  async clone(body: CloneTemplateModel, request: Request): Promise<CloneTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const { id, templateName } = body;
      const template = await this.templateDAO.findById(id);
      if (!template) {
        throw new NotFoundException('模板不存在');
      }
      const isAdminUser = await this.isAdmin(uid.toString());
      const templateUid = this.extractUserId(template.uid);
      if (!isAdminUser && templateUid !== uid.toString()) {
        throw new RegistrationError('无权克隆此模板');
      }
      const newName = templateName || `${template.templateName} (副本)`;
      const nameExists = await this.templateDAO.checkNameExists(uid.toString(), newName);
      if (nameExists) {
        throw new RegistrationError('模板名称已存在');
      }
      const result = await this.templateDAO.clone(id, newName, uid.toString());
      return result;
    } catch (error) {
      this.logger.error(`克隆模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 分页查询模板列表
   */
  async query(body: QueryTemplateModel, request: Request): Promise<QueryTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const isAdminUser = await this.isAdmin(uid.toString());
      const filters = this.cleanQueryFilters(body);
      const queryParams = {
        ...filters,
        sortOrder: (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') ? filters.sortOrder : 'desc' as 'asc' | 'desc',
      };

      let result;
      if (isAdminUser) {
        result = await this.templateDAO.query(queryParams);
      } else {
        result = await this.templateDAO.query({
          ...queryParams,
          uid: uid.toString(),
        });
      }

      return result;
    } catch (error) {
      this.logger.error(`分页查询模板列表失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 查询所有模板(不分页)
   */
  async findAll(body: QueryTemplateModel, request: Request): Promise<FindAllTemplateResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const isAdminUser = await this.isAdmin(uid.toString());
      const filters = this.cleanQueryFilters(body);

      let result;
      if (isAdminUser) {
        result = await this.templateDAO.findAll(filters);
      } else {
        result = await this.templateDAO.findByUserId(uid.toString(), filters);
      }

      return result;
    } catch (error) {
      this.logger.error(`查询所有模板失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 清理查询过滤条件
   * 移除空字符串、"全部"类的特殊值
   */
  private cleanQueryFilters(filters: QueryTemplateModel): Partial<QueryTemplateModel> {
    const cleaned = { ...filters };
    const fieldsToClean = ['templateName', 'routeId', 'componentId', 'parentId', 'channel', 'status'];
    fieldsToClean.forEach(field => {
      const value = cleaned[field];
      if (
        value === '' || 
        value === undefined || 
        value === null ||
        (typeof value === 'string' && value.includes('全部'))
      ) {
        delete cleaned[field];
      }
    });

    return cleaned;
  }

  /**
   * 获取用户模板统计
   */
  async getStats(request: Request): Promise<GetTemplateStatsResponse> {
    try {
      const { _id: uid } = get(request, 'user');

      const total = await this.templateDAO.countByUserId(uid.toString());
      const templates = await this.templateDAO.findByUserId(uid.toString());

      const activeCount = templates.filter(t => t.status === 'active').length;
      const inactiveCount = templates.filter(t => t.status === 'inactive').length;

      return {
        total,
        activeCount,
        inactiveCount,
      };
    } catch (error) {
      this.logger.error(`获取模板统计失败: ${error.message}`);
      throw error;
    }
  }
}

