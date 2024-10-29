import { Schema, model, Document } from 'mongoose';

const COLLECT_NAME = 'Collect';
export interface CollectModel extends Document {
  pid: string;
  uid: [],
  createdTime: Date;
  updateTime: Date;
}

export const CollectSchema = new Schema<CollectModel>(
  {
    pid: {
      type: String,
      unique: true,
      required: true,
    },
    uid: {
      type: [],
      required: true,
      default: [],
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
    collection: COLLECT_NAME,
  },
);

export default model<CollectModel>(COLLECT_NAME, CollectSchema);
