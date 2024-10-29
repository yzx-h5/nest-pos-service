import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class MessageStructure {
  @ApiProperty({
    description: 'Array of messages',
    type: 'object',
    example: [
      { role: 'user', content: 'describe' }
    ],
  })
  messages: { role: string; content: string }[];

  @ApiProperty({
    description: 'Boolean indicating stream',
    example: true,
  })
  stream: boolean;

  @ApiProperty({
    description: 'Maximum tokens',
    example: 512,
  })
  max_tokens: number;

  @ApiProperty({
    description: 'Temperature value',
    example: 0.7,
  })
  temperature: number;

  @ApiProperty({
    description: 'Top probability value',
    example: 0.7,
  })
  top_p: number;

  @ApiProperty({
    description: 'Top k value',
    example: 50,
  })
  top_k: number;

  static schema = Joi.object({
    messages: Joi.array().items(
      Joi.object({
        role: Joi.string().required(),
        content: Joi.string().required(),
      })
    ),
    stream: Joi.boolean().required(),
    max_tokens: Joi.number().required(),
    temperature: Joi.number().required(),
    top_p: Joi.number().required(),
    top_k: Joi.number().required(),
  });

  static validate(data: any): any {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}