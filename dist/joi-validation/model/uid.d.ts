import * as Joi from 'joi';
export declare class UserIdModel {
    id: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
