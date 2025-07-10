import { Schema, model, Document } from 'mongoose';

const ROLE_NAME = 'Role';

export interface RoleModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  roleName: string;
  roleCode: string;
  description?: string;
  apiPermissions: string[]; // API权限列表
  routePermissions: string[]; // 路由权限列表
  status: 'active' | 'inactive';
  createdTime: Date;
  updateTime: Date;
}

export const RoleSchema = new Schema<RoleModel>(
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
    roleName: {
      type: String,
      required: true,
    },
    roleCode: {
      type: String,
      unique: true,
      required: true,
    },
    description: {
      type: String,
    },
    apiPermissions: {
      type: [String],
      default: [],
    },
    routePermissions: {
      type: [String],
      default: [],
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
    collection: ROLE_NAME,
  },
);

export default model<RoleModel>(ROLE_NAME, RoleSchema); 