import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class ApiModel {
  @ApiProperty({
    description: 'API ID (自动生成)',
    example: 'api_001',
    required: false,
  })
  id?: string;

  @ApiProperty({
    description: 'API Key',
    example: 'user_login',
  })
  key: string;

  @ApiProperty({
    description: 'API Value/Endpoint',
    example: '/api/user/login',
  })
  value: string;

  @ApiProperty({
    description: 'HTTP Method',
    example: 'POST',
    enum: ['GET', 'POST', 'PUT', 'DELETE'],
  })
  method: string;

  @ApiProperty({
    description: 'API Status',
    example: 'active',
    enum: ['active', 'inactive'],
    required: false,
  })
  status?: string;

  static schema = Joi.object({
    id: Joi.string().optional(),
    key: Joi.string().required(),
    value: Joi.string().required(),
    method: Joi.string().valid('GET', 'POST', 'PUT', 'DELETE').required(),
    status: Joi.string().valid('active', 'inactive').default('active'),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class ApiUpdateModel {
  @ApiProperty({
    description: 'API ID',
    example: 'api_001',
  })
  id: string;

  @ApiProperty({
    description: 'API Key',
    example: 'user_login',
    required: false,
  })
  key?: string;

  @ApiProperty({
    description: 'API Value/Endpoint',
    example: '/api/user/login',
    required: false,
  })
  value?: string;

  @ApiProperty({
    description: 'HTTP Method',
    example: 'POST',
    enum: ['GET', 'POST', 'PUT', 'DELETE'],
    required: false,
  })
  method?: string;

  @ApiProperty({
    description: 'API Status',
    example: 'active',
    enum: ['active', 'inactive'],
    required: false,
  })
  status?: string;

  static schema = Joi.object({
    id: Joi.string().required(),
    key: Joi.string().optional(),
    value: Joi.string().optional(),
    method: Joi.string().valid('GET', 'POST', 'PUT', 'DELETE').optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class GetApiByIdModel {
  @ApiProperty({
    description: 'API ID',
    example: 'api_001',
  })
  id: string;

  static schema = Joi.object({
    id: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class DeleteApiModel {
  @ApiProperty({
    description: 'API ID',
    example: 'api_001',
  })
  id: string;

  static schema = Joi.object({
    id: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class BatchDeleteApiModel {
  @ApiProperty({
    description: 'API ID 列表',
    example: ['api_001', 'api_002'],
  })
  ids: string[];

  static schema = Joi.object({
    ids: Joi.array().items(Joi.string()).required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
} 