import { Schema, model } from 'mongoose';
import { RoleModel } from '../../domain/role';

const ROLE_NAME = 'Role';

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