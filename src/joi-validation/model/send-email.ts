import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class EmailModel {
  @ApiProperty({
    description: '用户的电子邮件地址',
    example: 'user@example.com',
  })
  email: string;

  static schema = Joi.object({
    email: Joi.string().email().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
