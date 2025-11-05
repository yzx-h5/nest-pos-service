import * as Joi from 'joi';

// 创建模板验证
export class CreateTemplateModel {
  templateName: string;
  templateData: string;
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  version?: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  status?: string;
}

export const createTemplateSchema = Joi.object({
  templateName: Joi.string().required().min(1).max(100).messages({
    'string.empty': '模板名称不能为空',
    'string.min': '模板名称至少1个字符',
    'string.max': '模板名称最多100个字符',
    'any.required': '模板名称是必填项',
  }),
  templateData: Joi.string().required().messages({
    'string.empty': '模板数据不能为空',
    'any.required': '模板数据是必填项',
  }),
  routeId: Joi.string().allow('').optional(),
  componentId: Joi.string().allow('').optional(),
  parentId: Joi.string().allow('').optional(),
  channel: Joi.string().allow('').optional(),
  version: Joi.string().optional().default('1.0.0'),
  effectiveDate: Joi.date().optional().allow(null),
  expiryDate: Joi.date().optional().allow(null),
  status: Joi.string().valid('active', 'inactive').optional().default('active'),
});

// 更新模板验证
export class UpdateTemplateModel {
  id: string;
  templateName?: string;
  templateData?: string;
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  version?: string;
  effectiveDate?: Date;
  expiryDate?: Date;
  status?: string;
}

export const updateTemplateSchema = Joi.object({
  id: Joi.string().required().messages({
    'string.empty': '模板ID不能为空',
    'any.required': '模板ID是必填项',
  }),
  templateName: Joi.string().min(1).max(100).optional(),
  templateData: Joi.string().optional(),
  routeId: Joi.string().allow('').optional(),
  componentId: Joi.string().allow('').optional(),
  parentId: Joi.string().allow('').optional(),
  channel: Joi.string().allow('').optional(),
  version: Joi.string().optional(),
  effectiveDate: Joi.date().optional().allow(null),
  expiryDate: Joi.date().optional().allow(null),
  status: Joi.string().valid('active', 'inactive').optional(),
});

// 获取模板详情验证
export class GetTemplateModel {
  id: string;
}

export const getTemplateSchema = Joi.object({
  id: Joi.string().required().messages({
    'string.empty': '模板ID不能为空',
    'any.required': '模板ID是必填项',
  }),
});

// 删除模板验证
export class DeleteTemplateModel {
  id: string;
}

export const deleteTemplateSchema = Joi.object({
  id: Joi.string().required().messages({
    'string.empty': '模板ID不能为空',
    'any.required': '模板ID是必填项',
  }),
});

// 批量删除模板验证
export class BatchDeleteTemplateModel {
  ids: string[];
}

export const batchDeleteTemplateSchema = Joi.object({
  ids: Joi.array().items(Joi.string()).min(1).required().messages({
    'array.min': '至少选择一个模板',
    'any.required': '模板ID列表是必填项',
  }),
});

// 克隆模板验证
export class CloneTemplateModel {
  id: string;
  templateName?: string;
}

export const cloneTemplateSchema = Joi.object({
  id: Joi.string().required().messages({
    'string.empty': '模板ID不能为空',
    'any.required': '模板ID是必填项',
  }),
  templateName: Joi.string().optional().messages({
    'string.empty': '新模板名称不能为空',
  }),
});

// 查询模板验证
export class QueryTemplateModel {
  templateName?: string;
  routeId?: string;
  componentId?: string;
  parentId?: string;
  channel?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: string;
}

export const queryTemplateSchema = Joi.object({
  templateName: Joi.string().optional().allow(''),
  routeId: Joi.string().optional().allow(''),
  componentId: Joi.string().optional().allow(''),
  parentId: Joi.string().optional().allow(''),
  channel: Joi.string().optional().allow(''),
  status: Joi.string().valid('active', 'inactive', '').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  pageSize: Joi.number().integer().min(1).max(100).optional().default(10),
  sortBy: Joi.string().optional().default('createdTime'),
  sortOrder: Joi.string().valid('asc', 'desc').optional().default('desc'),
});

