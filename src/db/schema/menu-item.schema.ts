import { Schema, model, Document } from 'mongoose';

const MENU_ITEM_NAME = 'MenuItem';

export interface MenuItemModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  title: string;
  path: string;
  icon?: string;
  parentId?: string;
  level?: number;
  order?: number;
  isActive: boolean;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

export const MenuItemSchema = new Schema<MenuItemModel>(
  {
    id: {
      type: String,
      unique: true,
      required: true,
    },
    uid: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    title: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    icon: {
      type: String,
      required: false,
    },
    parentId: {
      type: String,
      default: null,
    },
    level: {
      type: Number,
      default: null,
    },
    order: {
      type: Number,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    }
  },
  {
    collection: MENU_ITEM_NAME,
  },
);

export default model<MenuItemModel>(MENU_ITEM_NAME, MenuItemSchema); 