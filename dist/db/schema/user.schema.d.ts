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
export declare const UserSchema: Schema<any, import("mongoose").Model<any, any, any, any, any, any>, {}, {}, {}, {}, {
    collection: string;
}, {
    role: "closed" | "user" | "admin" | "moderator";
    uiSecItemList: any[];
    createdTime: Date;
    updatedTime: Date;
    username?: number;
    email?: string;
    avatar?: string;
    realName?: string;
    password?: string;
    mobile?: string;
    shippingAddress?: {
        zip?: string;
        street?: string;
        city?: string;
        country?: string;
    };
}, Document<unknown, {}, import("mongoose").FlatRecord<{
    role: "closed" | "user" | "admin" | "moderator";
    uiSecItemList: any[];
    createdTime: Date;
    updatedTime: Date;
    username?: number;
    email?: string;
    avatar?: string;
    realName?: string;
    password?: string;
    mobile?: string;
    shippingAddress?: {
        zip?: string;
        street?: string;
        city?: string;
        country?: string;
    };
}>> & import("mongoose").FlatRecord<{
    role: "closed" | "user" | "admin" | "moderator";
    uiSecItemList: any[];
    createdTime: Date;
    updatedTime: Date;
    username?: number;
    email?: string;
    avatar?: string;
    realName?: string;
    password?: string;
    mobile?: string;
    shippingAddress?: {
        zip?: string;
        street?: string;
        city?: string;
        country?: string;
    };
}> & {
    _id: import("mongoose").Types.ObjectId;
}>;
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
    updatedTime: Date;
}
declare const _default: import("mongoose").Model<UserModel, {}, {}, {}, Document<unknown, {}, UserModel> & UserModel & Required<{
    _id: string;
}>, any>;
export default _default;
