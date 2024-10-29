import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class UploadModel {
  @ApiProperty({
    description: 'file',
    example: '',
  })
  file: Buffer;
  static schema = Joi.object({
    file: Joi.binary().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
