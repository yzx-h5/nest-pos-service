import * as Joi from 'joi';
export declare class DocIdModel {
    docId: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
