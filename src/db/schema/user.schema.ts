import { Schema, model, Document } from 'mongoose';
const USER_NAME = 'User';
export interface UserModel extends Document {
  _id: string;
  username: string;
  uiSecItemList: any;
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
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator', 'closed'],
      default: 'user',
    },
    uiSecItemList: {
      type: Array,
      default: [
        'PRODUCT>CREATE',
        'PRODUCT_COLLECT',
        'PRODUCT_CANCEL_COLLECT',
        'PRODUCT>FINDALL',
        'USER>GETBYID',
        'USER>UPDATE',
        'FILE>DELETE',
        'FILE>GET',
        'FILE>UPLOADDOCUMENT',
        'PRODUCT>DELETE',
        'PRODUCT>GETBYID',
        'PRODUCT>UPDATE',
        'API>CREATE',
        'API>DELETE',
        'API>FINDALL',
        'API>GETBYID',
        'API>UPDATE'
      ],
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
