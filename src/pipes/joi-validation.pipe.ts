import { Schema } from 'joi';
import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

import { RequestParamsError } from '@/error/common.error';

@Injectable()
export class JoiValidationPipe implements PipeTransform {
  transform(value: string, metadata: ArgumentMetadata) {
    const metatype = metadata.metatype;
    const joiValidation = new metatype();
    if (joiValidation.schema) {
      const schema = joiValidation.schema() as Schema;
      const valid = schema.validate(value, {
        allowUnknown: true,
      });
      if (valid.error) {
        throw new RequestParamsError(valid.error.message);
      }
      return valid.value;
    } else if (joiValidation.validate) {
      joiValidation.validate(value);
      return;
    }
    return value;
  }
}
