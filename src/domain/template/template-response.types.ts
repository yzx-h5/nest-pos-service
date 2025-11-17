import { TemplateModel } from './index';

// 用户信息（populate 后的结构）
export interface PopulatedUserInfo {
  _id: string;
  username?: string;
  email?: string;
  realName?: string;
}

// 模板信息（populate 后的结构）
export interface TemplateInfo extends Omit<TemplateModel, 'uid'> {
  uid?: PopulatedUserInfo | string;
}

// 创建模板响应
export interface CreateTemplateResponse extends TemplateModel {}

// 获取模板响应
export type GetTemplateResponse = TemplateModel | null;

// 更新模板响应
export type UpdateTemplateResponse = TemplateModel | null;

// 删除模板响应
export type DeleteTemplateResponse = TemplateModel | null;

// 批量删除模板响应
export interface BatchDeleteTemplateResponse {
  deletedCount: number;
}

// 克隆模板响应
export interface CloneTemplateResponse extends TemplateModel {}

// 分页查询模板响应
export interface QueryTemplateResponse {
  total: number;
  page: number;
  pageSize: number;
  records: TemplateModel[];
}

// 查询所有模板响应
export type FindAllTemplateResponse = TemplateModel[];

// 获取模板统计响应
export interface GetTemplateStatsResponse {
  total: number;
  activeCount: number;
  inactiveCount: number;
}

