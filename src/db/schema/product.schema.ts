import { Schema, model, Document } from 'mongoose';

const PRODUCT_NAME = 'Product';
export interface ProductModel extends Document {
  pid: string;
  aid?: string;
  uid?: Schema.Types.ObjectId;
  thumbnail?: string;
  applicantID: string;
  insureds: [];
  proposers: [];
  plans: [];
  productName: string;
  describe: string;
  createdTime: Date;
  updateTime: Date;
  onlineTime?: Date;
  endTime?: Date;
}

export const ProductSchema = new Schema<ProductModel>(
  {
    pid: {
      type: String,
      unique: true,
      required: true,
    },
    aid: {
      type: String,
      sparse: true,
    },
    uid: { 
      type: Schema.Types.ObjectId, 
      ref: 'User'
     },
    thumbnail: {
      type: String,
    },
    applicantID: {
      type: String,
    },
    insureds: {
      type: [
        {},
      ],
      required: true,
    },
    proposers: {
      type: [
        {},
      ],
      required: true,
    },
    plans: {
      type: [
        {},
      ],
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    describe: {
      type: String,
    },
    createdTime: {
      type: Date,
      default: Date.now,
    },
    updateTime: {
      type: Date,
      default: Date.now,
    },
    onlineTime: {
      type: Date,
    },
    endTime: {
      type: Date,
    },
  },
  {
    collection: PRODUCT_NAME,
  },
);

export default model<ProductModel>(PRODUCT_NAME, ProductSchema);
