import { Schema, model } from 'mongoose';
import { CollectModel } from '../../domain/collect';

const COLLECT_NAME = 'Collect';

export const CollectSchema = new Schema<CollectModel>(
  {
    pid: {
      type: String,
      unique: true,
      required: true,
    },
    uid: {
      type: [String],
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
