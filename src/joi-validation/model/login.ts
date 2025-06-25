import * as Joi from 'joi';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginModel {
  username: string;

  @ApiPropertyOptional({
    description: '用户的电子邮件地址',
    example: '317980448@qq.com',
  })
  email?: string;

  @ApiProperty({
    description: '用户的密码',
    example: 'U2FsdGVkX19z2zh5heOD4/GcBK17I3MLVgjQ/0tEgYk=',
  })
  password: string;

  static schema = Joi.object({
    username: Joi.string(),
    email: Joi.string().email(),
    password: Joi.string().required(),
  }).or('username', 'email');

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`验证失败: ${error.message}`);
    }
    return value;
  }
}
