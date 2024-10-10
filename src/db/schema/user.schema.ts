import { Schema, model, Document } from 'mongoose';
const USER_NAME = 'User';
export const UserSchema = new Schema(
  {
    username: {
      type: Number,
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
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator', 'closed'],
      default: 'user',
    },
    uiSecItemList: {
      type: Array,
      default: ['PRODUCT>FINDALL'],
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

export interface UserModel extends Document {
  _id: string;
  username: string;
  uiSecItemList: [];
  email: string;
  realName: string;
  mobile: string;
  password: string;
  avatar: string;
  shippingAddress: object;
  role: string;
  createdTime: Date;
  updateTime: Date;
}

export default model<UserModel>(USER_NAME, UserSchema);
