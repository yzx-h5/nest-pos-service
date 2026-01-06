import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class EventRegistryConfigUpdateModel {
  @ApiProperty({
    description: '起始页码',
    example: 1,
    required: false,
  })
  articlesPage?: number;

  @ApiProperty({
    description: '每页数量',
    example: 50,
    required: false,
  })
  articlesCount?: number;

  @ApiProperty({
    description: '每天触发时间(HH:mm)',
    example: '02:30',
    required: false,
  })
  triggerTime?: string;

  @ApiProperty({
    description: '最大并发数',
    example: 5,
    required: false,
  })
  maxConcurrency?: number;

  @ApiProperty({
    description: '处理频率(ms)',
    example: 5000,
    required: false,
  })
  processIntervalMs?: number;

  @ApiProperty({
    description: '是否启用定时触发',
    example: true,
    required: false,
  })
  enabled?: boolean;

  static schema = Joi.object({
    articlesPage: Joi.number().integer().min(1),
    articlesCount: Joi.number().integer().min(1),
    triggerTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/),
    maxConcurrency: Joi.number().integer().min(1),
    processIntervalMs: Joi.number().integer().min(1000),
    enabled: Joi.boolean(),
  }).min(1);
}

export type EventRegistryConfigUpdateRequest = {
  articlesPage?: number;
  articlesCount?: number;
  triggerTime?: string;
  maxConcurrency?: number;
  processIntervalMs?: number;
  enabled?: boolean;
};
