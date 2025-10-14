import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAISessionModel {
  @ApiProperty({
    description: '会话标题',
    example: '新对话',
  })
  title: string;

  @ApiProperty({
    description: '用户ID',
    example: 'user123',
  })
  userId: string;

  static schema = Joi.object({
    title: Joi.string().max(500).required(),
    userId: Joi.string().required(),
  });
}

export class GetAISessionsModel {
  @ApiProperty({
    description: '用户ID',
    example: 'user123',
  })
  userId: string;

  @ApiProperty({
    description: '页码',
    example: 1,
    required: false,
  })
  page?: number;

  @ApiProperty({
    description: '每页数量',
    example: 20,
    required: false,
  })
  limit?: number;

  static schema = Joi.object({
    userId: Joi.string().required(),
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(20),
  });
}

export class GetAISessionMessagesModel {
  @ApiProperty({
    description: '页码',
    example: 1,
    required: false,
  })
  page?: number;

  @ApiProperty({
    description: '每页数量',
    example: 100,
    required: false,
  })
  limit?: number;

  static schema = Joi.object({
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(200).default(100),
  });
}

export class CreateAISessionMessageModel {
  @ApiProperty({
    description: '消息角色',
    example: 'user',
    enum: ['user', 'assistant'],
  })
  role: 'user' | 'assistant';

  @ApiProperty({
    description: '消息内容',
    example: '你好，请介绍一下自己',
  })
  content: string;

  @ApiProperty({
    description: '时间戳（用于显示）',
    example: '10:30:45',
  })
  timestamp: string;

  static schema = Joi.object({
    role: Joi.string().valid('user', 'assistant').required(),
    content: Joi.string().max(10000).required(),
    timestamp: Joi.string().required(),
  });
}

export class UpdateAISessionModel {
  @ApiProperty({
    description: '会话标题',
    example: '更新后的标题',
    required: false,
  })
  title?: string;

  @ApiProperty({
    description: '最后一条消息预览',
    example: '你好，请介绍一下自己',
    required: false,
  })
  lastMessage?: string;

  static schema = Joi.object({
    title: Joi.string().max(500).optional(),
    lastMessage: Joi.string().max(100).optional(),
  });
}

export class BatchDeleteAISessionsModel {
  @ApiProperty({
    description: '要删除的会话ID列表',
    example: ['session_001', 'session_002'],
  })
  sessionIds: string[];

  static schema = Joi.object({
    sessionIds: Joi.array().items(Joi.string()).min(1).required(),
  });
}
