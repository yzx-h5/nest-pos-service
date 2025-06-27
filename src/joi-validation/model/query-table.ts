import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class QueryTableModel {
  @ApiProperty({
    description: '过滤器',
    example: {},
  })
  filters: object;

  @ApiProperty({
    description: '当前页码',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: '每页显示的数量',
    example: 10,
  })
  pageSize: number;

  @ApiProperty({
    description: '排序字段',
    example: 'pid',
  })
  sortBy: string;

  @ApiProperty({
    description: '排序顺序',
    example: 'asc',
  })
  sortOrder: string;

  static schema = Joi.object({
    filters: Joi.object(),
    page: Joi.number().integer().min(1).required(),
    pageSize: Joi.number().integer().min(1).required(),
    sortBy: Joi.string().required(),
    sortOrder: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
