import { Document, Schema, Types } from 'mongoose';

// 导出响应类型
export * from './template-response.types';

// 模板状态枚举
export enum TemplateStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

// 模板模型接口
export interface TemplateModel extends Document<Types.ObjectId> {
  _id: Types.ObjectId;
  id: string;
  uid: Schema.Types.ObjectId;
  templateName: string;
  templateData: string;
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  version?: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

// 模板组件接口 (用于解析 templateData)
export interface TemplateComponent {
  id: string;
  type: string;
  props: Record<string, unknown>;
  children: TemplateComponent[];
  style: Record<string, unknown>;
}

// 创建模板 DTO
export interface CreateTemplateDto {
  templateName: string;
  templateData: string | TemplateComponent[]; // 支持字符串或对象数组
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  version?: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  status?: TemplateStatus;
}

// 更新模板 DTO
export interface UpdateTemplateDto {
  id: string;
  templateName?: string;
  templateData?: string | TemplateComponent[];
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  version?: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  status?: TemplateStatus;
}

// 查询模板 DTO
export interface QueryTemplateDto {
  uid?: string;
  templateName?: string;
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  status?: TemplateStatus;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

