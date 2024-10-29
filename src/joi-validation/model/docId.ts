import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class DocIdModel {
  @ApiProperty({
    description: '文档的唯一标识符',
    example: '12345',
  })
  docId: string;
  static schema = Joi.object({
    docId: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
