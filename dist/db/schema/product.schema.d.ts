/// <reference types="mongoose/types/aggregate" />
/// <reference types="mongoose/types/callback" />
/// <reference types="mongoose/types/collection" />
/// <reference types="mongoose/types/connection" />
/// <reference types="mongoose/types/cursor" />
/// <reference types="mongoose/types/document" />
/// <reference types="mongoose/types/error" />
/// <reference types="mongoose/types/expressions" />
/// <reference types="mongoose/types/helpers" />
/// <reference types="mongoose/types/middlewares" />
/// <reference types="mongoose/types/indexes" />
/// <reference types="mongoose/types/models" />
/// <reference types="mongoose/types/mongooseoptions" />
/// <reference types="mongoose/types/pipelinestage" />
/// <reference types="mongoose/types/populate" />
/// <reference types="mongoose/types/query" />
/// <reference types="mongoose/types/schemaoptions" />
/// <reference types="mongoose/types/schematypes" />
/// <reference types="mongoose/types/session" />
/// <reference types="mongoose/types/types" />
/// <reference types="mongoose/types/utility" />
/// <reference types="mongoose/types/validation" />
/// <reference types="mongoose/types/virtuals" />
/// <reference types="mongoose/types/inferschematype" />
/// <reference types="mongoose/types/inferrawdoctype" />
import { Schema, Document } from 'mongoose';
export declare const ProductSchema: Schema<ProductModel, import("mongoose").Model<ProductModel, any, any, any, Document<unknown, any, ProductModel> & ProductModel & Required<{
    _id: unknown;
}>, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ProductModel, Document<unknown, {}, import("mongoose").FlatRecord<ProductModel>> & import("mongoose").FlatRecord<ProductModel> & Required<{
    _id: unknown;
}>>;
export interface ProductModel extends Document {
    pid: string;
    aid?: string;
    uid?: string;
    thumbnail?: string;
    applicantID: string;
    insureds: {};
    proposers: {};
    plan: {};
    productName: string;
    createdTime: Date;
    updatedTime: Date;
    onlineTime?: Date;
    endTime?: Date;
}
declare const _default: import("mongoose").Model<ProductModel, {}, {}, {}, Document<unknown, {}, ProductModel> & ProductModel & Required<{
    _id: unknown;
}>, any>;
export default _default;
