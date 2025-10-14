import { Schema, Document } from 'mongoose';

// 菜单项模型接口（用于 Mongoose）
export interface MenuItemModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  title: string;
  path: string;
  componentPath: string;
  icon?: string;
  parentId?: string;
  level?: number;
  order?: number;
  isActive: boolean;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

