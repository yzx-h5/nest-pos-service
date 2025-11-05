import { Schema } from 'mongoose';
import { TemplateModel } from '@/domain/template';

export const TemplateSchema = new Schema<TemplateModel>(
  {
    id: {
      type: String,
      required: true,
    },
    uid: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    templateName: {
      type: String,
      required: true,
    },
    templateData: {
      type: String,
      required: true,
    },
    routeId: {
      type: String,
      default: '',
    },
    componentId: {
      type: String,
      default: '',
    },
    parentId: {
      type: String,
      default: '',
    },
    channel: {
      type: String,
      default: '',
    },
    version: {
      type: String,
      default: '1.0.0',
    },
    effectiveDate: {
      type: Date,
      default: null,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      default: 'active',
    },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'templates',
  }
);

// 创建索引
TemplateSchema.index({ id: 1 }, { unique: true });
TemplateSchema.index({ uid: 1, createdTime: -1 });
TemplateSchema.index({ status: 1 });
TemplateSchema.index({ routeId: 1 });
TemplateSchema.index({ componentId: 1 });
TemplateSchema.index({ effectiveDate: 1, expiryDate: 1 });
TemplateSchema.index({ templateName: 'text' }); // 全文搜索

