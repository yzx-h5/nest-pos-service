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

export class BatchDeleteFileModel {
  @ApiProperty({
    description: '文档ID列表',
    example: ['12345', '67890'],
  })
  docIds: string[];

  static schema = Joi.object({
    docIds: Joi.array().items(Joi.string()).required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
