import { ApiProperty } from '@nestjs/swagger';
import * as Joi from 'joi';
import { Types } from 'mongoose';
const { ObjectId } = Types;

export class CompetenceModel {
  @ApiProperty({
    description: '唯一标识符 (ObjectId 格式)',
    example: '60d5f8e2f4b9a18f35d8e1e1',
  })
  id: string;

  @ApiProperty({
    description: '接口kye数组,还未在DB中添加（待定）',
    example: ["USER>COMPETENCE","USER>FINDALL","FILE>UPLOADDOCUMENT","FILE>GET"],
  })
  uiSecItemList: [];
  static schema = Joi.object({
    id: Joi.string()
      .custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
          throw new Error('Requires ObjectId format');
        }
        return value;
      })
      .required(),
    uiSecItemList: Joi.array().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
