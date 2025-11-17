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
   * uid 可能是 Types.ObjectId 或 populated 的 PopulatedUserInfo 对象
   */
  private extractUserId(uid: Types.ObjectId | PopulatedUserInfo | unknown): string {
    // 检查是否是 ObjectId 实例
    if (uid instanceof Types.ObjectId) {
      return uid.toString();
    }
    // 检查是否是 populated 的对象（有 _id 属性）
    if (
      typeof uid === 'object' && 
      uid !== null && 
      '_id' in uid
    ) {
      const populatedUid = uid as { _id: string | Types.ObjectId };
      const id = populatedUid._id;
      return typeof id === 'string' ? id : id.toString();
    }
    // 否则尝试转换为 ObjectId 并转换为字符串
    return (uid as Types.ObjectId).toString();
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

      // 检查模板名称是否已存在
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

      // 检查权限: 管理员或模板所有者可以查看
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

      // 检查权限: 只有模板所有者可以更新
      const templateUid = this.extractUserId(template.uid);
      if (templateUid !== uid.toString()) {
        throw new RegistrationError('无权修改此模板');
      }

      // 如果更新了模板名称,检查是否重复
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

      // 检查权限: 只有模板所有者可以删除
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

      // 检查所有模板是否都属于当前用户
      for (const id of ids) {
        const template = await this.templateDAO.findById(id);
        if (!template) {
          continue; // 跳过不存在的模板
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

      // 检查权限: 管理员或模板所有者可以克隆
      const isAdminUser = await this.isAdmin(uid.toString());
      const templateUid = this.extractUserId(template.uid);
      if (!isAdminUser && templateUid !== uid.toString()) {
        throw new RegistrationError('无权克隆此模板');
      }

      // 生成新模板名称
      const newName = templateName || `${template.templateName} (副本)`;

      // 检查新名称是否重复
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

      // 检查是否是管理员
      const isAdminUser = await this.isAdmin(uid.toString());

      // 过滤掉无效的查询条件
      const filters = this.cleanQueryFilters(body);

      // 确保 sortOrder 是正确的类型
      const queryParams = {
        ...filters,
        sortOrder: (filters.sortOrder === 'asc' || filters.sortOrder === 'desc') ? filters.sortOrder : 'desc' as 'asc' | 'desc',
      };

      let result;
      if (isAdminUser) {
        // 管理员分页查询所有模板
        result = await this.templateDAO.query(queryParams);
      } else {
        // 普通用户只分页查询自己的模板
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

      // 检查是否是管理员
      const isAdminUser = await this.isAdmin(uid.toString());

      // 过滤掉无效的查询条件
      const filters = this.cleanQueryFilters(body);

      let result;
      if (isAdminUser) {
        // 管理员查询所有模板
        result = await this.templateDAO.findAll(filters);
      } else {
        // 普通用户只查询自己的模板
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

    // 需要清理的字段列表
    const fieldsToClean = ['templateName', 'routeId', 'componentId', 'parentId', 'channel', 'status'];

    fieldsToClean.forEach(field => {
      const value = cleaned[field];
      
      // 移除以下情况的过滤条件:
      // 1. 空字符串
      // 2. 包含"全部"的字符串
      // 3. undefined 或 null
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

