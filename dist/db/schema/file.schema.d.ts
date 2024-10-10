/// <reference types="node" />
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
export declare const DocumentSchema: Schema<any, import("mongoose").Model<any, any, any, any, any, any>, {}, {}, {}, {}, {
    collection: string;
}, {
    type: string;
    data: Buffer;
    name: string;
    createdTime: Date;
    updatedTime: Date;
    docId: string;
    createdUser: string;
    slice?: string;
    stream?: string;
    file?: string;
    size?: string;
    text?: string;
    lastModified?: string;
    arrayBuffer?: string;
    webkitRelativePath?: string;
}, Document<unknown, {}, import("mongoose").FlatRecord<{
    type: string;
    data: Buffer;
    name: string;
    createdTime: Date;
    updatedTime: Date;
    docId: string;
    createdUser: string;
    slice?: string;
    stream?: string;
    file?: string;
    size?: string;
    text?: string;
    lastModified?: string;
    arrayBuffer?: string;
    webkitRelativePath?: string;
}>> & import("mongoose").FlatRecord<{
    type: string;
    data: Buffer;
    name: string;
    createdTime: Date;
    updatedTime: Date;
    docId: string;
    createdUser: string;
    slice?: string;
    stream?: string;
    file?: string;
    size?: string;
    text?: string;
    lastModified?: string;
    arrayBuffer?: string;
    webkitRelativePath?: string;
}> & {
    _id: import("mongoose").Types.ObjectId;
}>;
export interface DocumentModel extends Document {
    docId: string;
    name: string;
    type: string;
    size: string;
    data: string;
    lastModified: string;
    arrayBuffer: string;
    webkitRelativePath: string;
    slice: string;
    stream: string;
    text: string;
    file: Buffer;
    createdUser: string;
    createdTime: Date;
    updatedTime: Date;
}
declare const _default: import("mongoose").Model<DocumentModel, {}, {}, {}, Document<unknown, {}, DocumentModel> & DocumentModel & Required<{
    _id: unknown;
}>, any>;
export default _default;
