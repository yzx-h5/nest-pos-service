import { Schema, model } from 'mongoose';
import { ProductModel, ProductStatus } from '../../domain';

const PRODUCT_NAME = 'Product';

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
    status: {
      type: String,
      enum: Object.values(ProductStatus),
      default: ProductStatus.DRAFT,
      required: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
      required: true,
    },
    reviewNote: {
      type: String,
      required: false,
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
