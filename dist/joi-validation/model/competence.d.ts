import * as Joi from 'joi';
export declare class CompetenceModel {
    id: string;
    uiSecItemList: [];
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
