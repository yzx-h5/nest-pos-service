import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';
export class RegisterModel {
  @ApiProperty({
    description: '用户的电子邮件地址',
    example: 'user@example.com',
  })
  email: string;

  @ApiProperty({
    description: '验证码',
    example: 123456,
  })
  code: number;

  @ApiProperty({
    description: '会话标识符',
    example: 'abcdef123456',
  })
  sessionID: string;

  @ApiProperty({
    description: '用户的密码',
    example: 'password123',
  })
  password: string;

  static schema = Joi.object({
    email: Joi.string().email().required(),
    code: Joi.number().required(),
    sessionID: Joi.string().required(),
    password: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`验证失败: ${error.message}`);
    }
    return value;
  }
}
