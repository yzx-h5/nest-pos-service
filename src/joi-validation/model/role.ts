import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class RoleModel {
  @ApiProperty({
    description: '角色ID (自动生成)',
    example: 'role_001',
    required: false,
  })
  id?: string;

  @ApiProperty({
    description: '角色名称',
    example: '管理员',
  })
  roleName: string;

  @ApiProperty({
    description: '角色代码',
    example: 'ADMIN',
  })
  roleCode: string;

  @ApiProperty({
    description: '角色描述',
    example: '系统管理员角色',
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: 'API权限列表',
    example: ['USER_CREATE', 'USER_UPDATE', 'USER_DELETE'],
    required: false,
  })
  apiPermissions?: string[];

  @ApiProperty({
    description: '路由权限列表',
    example: ['/dashboard', '/users', '/settings'],
    required: false,
  })
  routePermissions?: string[];

  @ApiProperty({
    description: '状态',
    example: 'active',
    enum: ['active', 'inactive'],
    required: false,
  })
  status?: 'active' | 'inactive';

  static schema = Joi.object({
    id: Joi.string().optional(),
    roleName: Joi.string().required(),
    roleCode: Joi.string().required(),
    description: Joi.string().optional(),
    apiPermissions: Joi.array().items(Joi.string()).optional(),
    routePermissions: Joi.array().items(Joi.string()).optional(),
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

export class RoleUpdateModel {
  @ApiProperty({
    description: '角色ID',
    example: 'role_001',
  })
  id: string;

  @ApiProperty({
    description: '角色名称',
    example: '管理员',
    required: false,
  })
  roleName?: string;

  @ApiProperty({
    description: '角色代码',
    example: 'ADMIN',
    required: false,
  })
  roleCode?: string;

  @ApiProperty({
    description: '角色描述',
    example: '系统管理员角色',
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: 'API权限列表',
    example: ['USER_CREATE', 'USER_UPDATE', 'USER_DELETE'],
    required: false,
  })
  apiPermissions?: string[];

  @ApiProperty({
    description: '路由权限列表',
    example: ['/dashboard', '/users', '/settings'],
    required: false,
  })
  routePermissions?: string[];

  @ApiProperty({
    description: '状态',
    example: 'active',
    enum: ['active', 'inactive'],
    required: false,
  })
  status?: 'active' | 'inactive';

  static schema = Joi.object({
    id: Joi.string().required(),
    roleName: Joi.string().optional(),
    roleCode: Joi.string().optional(),
    description: Joi.string().optional(),
    apiPermissions: Joi.array().items(Joi.string()).optional(),
    routePermissions: Joi.array().items(Joi.string()).optional(),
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

export class GetRoleByIdModel {
  @ApiProperty({
    description: '角色ID',
    example: 'role_001',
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

export class DeleteRoleModel {
  @ApiProperty({
    description: '角色ID',
    example: 'role_001',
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

export class BatchDeleteRoleModel {
  @ApiProperty({
    description: '角色ID列表',
    example: ['role_001', 'role_002'],
  })
  ids: string[];

  static schema = Joi.object({
    ids: Joi.array().items(Joi.string()).min(1).required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
} 