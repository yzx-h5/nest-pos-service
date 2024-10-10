import { get, isObject } from 'lodash';
import { ObjectSchema } from 'joi';

import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';


@Injectable()
export class JoiValidationPipe implements PipeTransform {
  constructor(private readonly schema: ObjectSchema) {}

  transform(value: any, metadata: ArgumentMetadata) {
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
