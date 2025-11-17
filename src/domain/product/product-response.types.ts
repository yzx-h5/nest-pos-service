import { ProductModel } from './product.types';
import { CollectModel } from '../collect';

// 查询响应类型（分页）
export interface QueryProductResponse {
  total: number;
  page: number;
  pageSize: number;
  records: ProductModel[];
  filters: Record<string, unknown>;
}

// 创建产品响应
export type CreateProductResponse = ProductModel;

// 更新产品响应
export type UpdateProductResponse = ProductModel;

// 删除产品响应
export type DeleteProductResponse = boolean;

// 获取产品响应
export type GetProductResponse = ProductModel | null;

// 收藏产品响应
export type CollectProductResponse = CollectModel;

// 取消收藏产品响应
export type CancelCollectProductResponse = CollectModel | null;

// 更新产品状态响应
export type UpdateProductStatusResponse = ProductModel;

