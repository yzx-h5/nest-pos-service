import { Schema, model, Document } from 'mongoose';
const USER_NAME = 'User';
export interface UserModel extends Document {
  _id: string;
  username: string;
  email: string;
  realName: string;
  mobile: string;
  password: string;
  avatar: string;
  shippingAddress: object;
  role: string;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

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
