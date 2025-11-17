import { get, isObject } from 'lodash';
import { ObjectSchema } from 'joi';

import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';


@Injectable()
export class JoiValidationPipe implements PipeTransform {
  constructor(private readonly schema: ObjectSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    // 只验证 body 类型的参数
    if (metadata.type !== 'body') {
      return value;
    }

    let objToValidate = {};
    if (!isObject(value)) {
      objToValidate = { [metadata.data]: value };
    }
    if (get(value, 'fieldname')) {
      return value;
    }
    const { error, value: sanitizedValue } = this.schema.validate(
      !isObject(value) ? objToValidate : value,
      { stripUnknown: true }
    );

    if (error) {
      throw new BadRequestException(`Validation failed: ${error.message}`);
    }

    return sanitizedValue;
  }
}
