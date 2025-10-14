import { Schema, model } from 'mongoose';
import { UserModel } from '../../domain/user';

const USER_NAME = 'User';

export const UserSchema = new Schema<UserModel>(
  {
    username: {
      type: String,
      unique: true,
    },
    email: {
      type: String,
      unique: true,
    },
    realName: {
      type: String,
    },
    mobile: {
      type: String,
    },
    password: {
      type: String,
    },
    avatar: {
      type: String,
    },
    shippingAddress: {
      street: String,
      city: String,
      country: String,
      zip: String,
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
    },
  },
  {
    collection: USER_NAME,
  },
);

export default model<UserModel>(USER_NAME, UserSchema);
