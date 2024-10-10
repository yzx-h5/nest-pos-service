import * as Joi from 'joi';
export declare class GetByPidModel {
    pid: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
