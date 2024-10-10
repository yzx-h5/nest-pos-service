import * as Joi from 'joi';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginModel {
  username: string;

  @ApiPropertyOptional({
    description: '用户的电子邮件地址',
    example: 'qq458247220@126.com',
  })
  email?: string;

  @ApiProperty({
    description: '用户的密码',
    example: 'U2FsdGVkX1/yUF04lRB8XRMjyrbzD5MqSdL9Pex8SrQ=',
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
