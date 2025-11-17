import { Types } from 'mongoose';
import { QueryTableModel } from '@/joi-validation/model';
import { ProductModel } from '@/joi-validation/model';
import { ProductStatus } from './product.types';

// 查询产品请求（包含分页和过滤）
export interface QueryProductRequest extends QueryTableModel {
  uid?: string | Types.ObjectId;
}

// 创建/更新产品请求
export interface UpsertProductRequest {
  dbData: ProductModel & {
    uid?: string | Types.ObjectId;
    status?: ProductStatus | string;
    reviewNote?: string;
  };
}

// 更新产品请求
export interface UpdateProductRequest extends Partial<ProductModel> {
  pid: string;
  role?: string;
  status?: ProductStatus | string;
  reviewNote?: string;
}

// 根据 PID 获取产品请求
export interface GetProductByPidRequest {
  pid: string;
  uid?: string | Types.ObjectId;
  role?: string;
}

// 验证身份请求
export interface VerifyIdentityRequest {
  pid: string;
  uid: string | Types.ObjectId;
  role?: string;
}

// 更新产品状态请求
export interface UpdateProductStatusRequest {
  pid: string;
  status?: ProductStatus | string;
  role?: string;
  reviewNote?: string;
}

// 查询响应类型（与 response types 保持一致）
export interface QueryProductDAOResponse {
  total: number;
  page: number;
  pageSize: number;
  records: ProductModel[];
  filters: Record<string, unknown>;
}

// 更新产品状态的数据类型
export interface UpdateProductStatusData {
  updateTime: string;
  status?: ProductStatus | string;
  reviewNote?: string;
  onlineTime?: string;
  endTime?: string;
}

