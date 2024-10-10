/// <reference types="node" />
import * as Joi from 'joi';
export declare class UploadModel {
    file: Buffer;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
