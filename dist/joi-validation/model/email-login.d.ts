import * as Joi from 'joi';
export declare class EmailLoginModel {
    email: string;
    code: number;
    sessionID: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
