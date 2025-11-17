import { ApiModel } from './index';

// 创建 API 响应
export interface CreateApiResponse extends ApiModel {}

// 获取 API 响应
export type GetApiResponse = ApiModel | null;

// 更新 API 响应
export type UpdateApiResponse = ApiModel | null;

// 删除 API 响应
export interface DeleteApiResponse {
  id: string;
}

// 批量删除 API 响应
export interface BatchDeleteApiResponse {
  deletedCount: number;
}

// 分页查询 API 响应
export interface QueryApiResponse {
  total: number;
  page: number;
  pageSize: number;
  records: ApiModel[];
  filters?: Record<string, unknown>;
}

// 查询所有 API 响应
export type FindAllApiResponse = ApiModel[];

