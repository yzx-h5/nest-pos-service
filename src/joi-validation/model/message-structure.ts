import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OpenAIChatRequest {
  messages: Message[];
  max_tokens: number;
  temperature: number;
  top_p: number;
  top_k: number;
}

export class MessageStructure implements OpenAIChatRequest {
  @ApiProperty({
    description: '消息数组',
    type: 'array',
    example: [
      { role: 'user', content: '你是什么模型？' }
    ],
  })
  messages: Message[];

  @ApiProperty({
    description: '最大token数量',
    example: 512,
  })
  max_tokens: number;

  @ApiProperty({
    description: '温度参数，控制输出的随机性',
    example: 0.7,
  })
  temperature: number;

  @ApiProperty({
    description: 'Top-p参数，控制核采样',
    example: 0.7,
  })
  top_p: number;

  @ApiProperty({
    description: 'Top-k参数，控制词汇选择',
    example: 50,
  })
  top_k: number;

  static schema = Joi.object({
    messages: Joi.array().items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant', 'system').required(),
        content: Joi.string().required(),
      })
    ).min(1).required(),
    max_tokens: Joi.number().integer().min(1).max(4096).required(),
    temperature: Joi.number().min(0).max(2).required(),
    top_p: Joi.number().min(0).max(1).required(),
    top_k: Joi.number().integer().min(1).max(100).required(),
  });

  static validate(data: unknown): OpenAIChatRequest {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}