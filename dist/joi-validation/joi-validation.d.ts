import { PipeTransform, ArgumentMetadata } from '@nestjs/common';
import * as Joi from 'joi';
export declare class JoiValidationPipe implements PipeTransform {
    private readonly schema;
    constructor(schema: Joi.ObjectSchema);
    transform(value: any, metadata: ArgumentMetadata): any;
}
