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
        'PRODUCT_CREATE',
        'PRODUCT_COLLECT',
        'PRODUCT_CANCEL_COLLECT',
        'PRODUCT_DELETE',
        'PRODUCT_FINDALL',
        'PRODUCT_GETBYID',
        'PRODUCT_UPDATE',
        'USER_FINDALL',
        'USER_GETBYID',
        'USER_UPDATE',
        'FILE_DELETE',
        'FILE_GET',
        'FILE_UPLOADDOCUMENT',
        'OPENAI_COMPLETIONS',
        'API_FINDALL'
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
