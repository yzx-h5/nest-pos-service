import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class EventRegistryArticlesModel {
  @ApiProperty({
    description: '关键词',
    example: '中国',
  })
  keyword: string;

  @ApiProperty({
    description: '页码',
    example: 1,
  })
  articlesPage: number;

  @ApiProperty({
    description: '每页数量',
    example: 2,
  })
  articlesCount: number;

  static schema = Joi.object({
    keyword: Joi.string().allow('').required(),
    articlesPage: Joi.number().integer().min(1).required(),
    articlesCount: Joi.number().integer().min(1).required(),
  });
}

export type EventRegistryArticlesRequest = {
  keyword: string;
  articlesPage: number;
  articlesCount: number;
};
