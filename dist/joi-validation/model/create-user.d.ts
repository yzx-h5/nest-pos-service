import * as Joi from 'joi';
export declare class UserModel {
    _id?: string;
    username: string;
    email: string;
    role?: string;
    uiSecItemList: [];
    avatar?: string;
    realName?: string;
    password: string;
    createdAt?: Date;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
