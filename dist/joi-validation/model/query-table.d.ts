import * as Joi from 'joi';
export declare class QueryTableModel {
    filters: object;
    page: number;
    pageSize: number;
    sortBy: string;
    sortOrder: string;
    static schema: Joi.ObjectSchema<any>;
    static validate(data: string): string;
}
