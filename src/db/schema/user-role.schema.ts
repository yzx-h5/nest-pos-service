import { Schema, model } from 'mongoose';
import { UserRoleModel } from '../../domain/user-role';

const USER_ROLE_NAME = 'UserRole';

export const UserRoleSchema = new Schema<UserRoleModel>(
  {
    id: {
      type: String,
      unique: true,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    roleId: {
      type: String,
      ref: 'Role',
      required: true,
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedTime: {
      type: Date,
      default: Date.now,
    },
    expiryTime: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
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
    collection: USER_ROLE_NAME,
  },
);

// 复合索引：用户ID + 角色ID 唯一
UserRoleSchema.index({ userId: 1, roleId: 1 }, { unique: true });

export default model<UserRoleModel>(USER_ROLE_NAME, UserRoleSchema); 