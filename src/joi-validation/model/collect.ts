import { ApiProperty } from '@nestjs/swagger';
import * as Joi from 'joi';
import { Types } from 'mongoose';

export class CollectModel {
  @ApiProperty({
    description: '产品唯一标识符',
    example: '001',
  })
  pid: string;

  static schema = Joi.object({
    pid: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
