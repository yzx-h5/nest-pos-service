import * as Joi from 'joi';
export declare class EmailModel {
    email: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
