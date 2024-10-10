import * as Joi from 'joi';
export declare class ProductModel {
    pid: string;
    aid?: string;
    applicantID?: string;
    thumbnail?: string;
    insureds?: string[];
    proposers?: string[];
    plan?: string[];
    productName?: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
