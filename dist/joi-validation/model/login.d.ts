import * as Joi from 'joi';
export declare class LoginModel {
    username: string;
    email?: string;
    password: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
