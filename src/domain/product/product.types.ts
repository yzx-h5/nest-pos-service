import { Document, Schema } from 'mongoose';

// 产品状态枚举
export enum ProductStatus {
  DRAFT = 'DRAFT',
  UNDER_REVIEW = 'UNDER_REVIEW', 
  REJECTED = 'REJECTED',
  APPROVED = 'APPROVED'
}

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
  status: ProductStatus;
  isPublic: boolean;
  reviewNote?: string;
  createdTime: Date;
  updateTime: Date;
  onlineTime?: Date;
  endTime?: Date;
} 