import { Schema, model, Document } from 'mongoose';

const API_NAME = 'Api';
export interface ApiModel extends Document {
  id: string;
  uid?: Schema.Types.ObjectId;
  key: string;
  value: string;
  method: string;
  status: string;
  createdTime: Date;
  updateTime: Date;
}

export const ApiSchema = new Schema<ApiModel>(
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
    key: {
      type: String,
      unique: true,
      required: true,
    },
    value: {
      type: String,
      unique: true,
      required: true,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE'],
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      required: true,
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
    collection: API_NAME,
  },
);

export default model<ApiModel>(API_NAME, ApiSchema);
