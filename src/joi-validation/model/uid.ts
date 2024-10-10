import * as Joi from 'joi';
import { Types } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';

const { ObjectId } = Types;

export class UserIdModel {
  @ApiProperty({
    description: '用户的唯一标识符，必须是有效的 ObjectId 格式',
    example: '60d5f60b3b67f7f2d1b1d2e1',
  })
  id: string;

  static schema = Joi.object({
    id: Joi.string()
      .custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
          throw new Error('Requires ObjectId format');
        }
        return value;
      })
      .required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
