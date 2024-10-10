import * as Joi from 'joi';
export declare class DeleteByPidModel {
    pid: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
