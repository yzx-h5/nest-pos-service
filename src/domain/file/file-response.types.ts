import { DocumentModel } from '../document';

// 用户信息（populate 后的结构）
export interface PopulatedUserInfo {
  _id: string;
  username?: string;
  email?: string;
  realName?: string;
}

// 文件信息（不包含 data 字段，用于列表查询）
export interface FileInfo extends Omit<DocumentModel, 'data' | 'uid'> {
  uid?: PopulatedUserInfo | string;
}

// 创建文件响应
export interface CreateFileResponse extends DocumentModel {}

// 删除文件响应
export interface DeleteFileResponse {
  success: boolean;
}

// 获取文件响应（通过 token）
export interface GetFileByTokenResponse extends DocumentModel {}

// 获取文件响应（可能为 null）
export type GetFileResponse = DocumentModel | null;

// OSS 上传响应（通用类型，具体结构取决于 OSS 服务返回）
export interface OssUploadResponse {
  [key: string]: unknown;
}

// 分页查询文件响应
export interface QueryFilesResponse {
  total: number;
  page: number;
  pageSize: number;
  records: FileInfo[];
  filters: Record<string, unknown>;
}

// 批量删除文件响应
export interface BatchDeleteFileResponse {
  deletedCount: number;
}

