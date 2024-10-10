import * as Joi from 'joi';
export declare class RegisterModel {
    email: string;
    code: number;
    sessionID: string;
    password: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
