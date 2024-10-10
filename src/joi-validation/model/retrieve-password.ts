import * as Joi from 'joi';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RetrievePasswordModel {
  @ApiProperty({
    description: '用户的电子邮件地址',
    example: 'xxx@example.com',
  })
  email: string;

  @ApiProperty({
    description: '验证码',
    example: 123456,
  })
  code: number;

  @ApiProperty({
    description: '会话标识符',
    example: 'xxxx-xxxx-xxxx-xxxx',
  })
  sessionID: string;

  @ApiPropertyOptional({
    description: '新密码',
    example: '123xxx',
  })
  password?: string;

  static schema = Joi.object({
    email: Joi.string().email().required(),
    code: Joi.number().required(),
    sessionID: Joi.string().required(),
    password: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
