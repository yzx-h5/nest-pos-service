import { ApiProperty } from '@nestjs/swagger';
import * as Joi from 'joi';
import { Types } from 'mongoose';

const { ObjectId } = Types;

export class UserModel {
  @ApiProperty({
    description: '用户唯一标识符 (ObjectId 格式)',
    example: '60d5f8e2f4b9a18f35d8e1e1',
    required: false,
  })
  _id?: string;


  @ApiProperty({
    description: '账号',
    example: '24556678374',
    required: true,
  })
  username: number;

  @ApiProperty({
    description: '电子邮件地址',
    example: '123@qq.com',
    required: false,
  })
  email?: string;

  @ApiProperty({
    description: '真实姓名',
    example: '柠檬汽水',
    required: false,
  })
  realName?: string;

  @ApiProperty({
    description: '手机号码',
    example: 12345678900,
    required: false,
  })
  mobile?: string;

  @ApiProperty({
    description: '头像',
    example: 'sada-1edqe-55hgg-js~~',
    required: false,
  })
  avatar?: string;

  @ApiProperty({
    description: '地址',
    type: Object,
    example: {
      street: 'xxx',
      city: 'xxx',
      country: 'xxx',
      zip: 'xxx',
    },
    required: false,
  })
  shippingAddress?: object;

  static schema = Joi.object({
    _id: Joi.string().custom((value, helpers) => {
      if (value && !ObjectId.isValid(value)) {
        return helpers.message('Requires ObjectId format' as any);
      }
      return value;
    }).optional(),
    username: Joi.number().required(),
    email: Joi.string(),
    realName: Joi.string(),
    mobile:Joi.string(),
    avatar: Joi.string(),
    shippingAddress: Joi.array()
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
