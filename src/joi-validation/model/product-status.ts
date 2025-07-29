import * as Joi from 'joi';
import { ProductStatus } from '../../domain/product/product.types';

export class UpdateProductStatusModel {
  static readonly schema = Joi.object({
    pid: Joi.string().required().description('产品ID'),
    status: Joi.string().valid(...Object.values(ProductStatus)).optional().description('产品状态'),
    onlineTime: Joi.string().optional().description('上线时间'),
    endTime: Joi.string().optional().description('结束时间'),
    reviewNote: Joi.string().allow('').optional().description('审核备注'),
  }).min(2); // 至少需要pid和一个要更新的字段

  constructor(
    public pid: string,
    public status?: string,
    public onlineTime?: string,
    public endTime?: string,
    public reviewNote?: string,
  ) {}
} 