import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class AssignUserRoleModel {
  @ApiProperty({
    description: '用户ID',
    example: '6843ecaf7a7dfd75dc054858',
  })
  userId: string;

  @ApiProperty({
    description: '角色ID列表',
    example: ['role_001', 'role_002'],
  })
  roleIds: string[];

  @ApiProperty({
    description: '角色过期时间',
    example: '2029-12-31T23:59:59.000Z',
    required: false,
  })
  expiryTime?: Date;

  static schema = Joi.object({
    userId: Joi.string().required(),
    roleIds: Joi.array().items(Joi.string()).min(1).required(),
    expiryTime: Joi.date().optional(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class RemoveUserRoleModel {
  @ApiProperty({
    description: '用户ID',
    example: '60d5f8e2f4b9a18f35d8e1e1',
  })
  userId: string;

  @ApiProperty({
    description: '角色ID列表',
    example: ['role_001', 'role_002'],
  })
  roleIds: string[];

  static schema = Joi.object({
    userId: Joi.string().required(),
    roleIds: Joi.array().items(Joi.string()).min(1).required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class GetUserRolesModel {
  @ApiProperty({
    description: '用户ID',
    example: '60d5f8e2f4b9a18f35d8e1e1',
  })
  userId: string;

  static schema = Joi.object({
    userId: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class AssignRolePermissionsModel {
  @ApiProperty({
    description: '角色ID',
    example: 'role_001',
  })
  roleId: string;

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

  static schema = Joi.object({
    roleId: Joi.string().required(),
    apiPermissions: Joi.array().items(Joi.string()).optional(),
    routePermissions: Joi.array().items(Joi.string()).optional(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class GetRoleUsersModel {
  @ApiProperty({
    description: '角色ID',
    example: 'role_001',
  })
  roleId: string;

  static schema = Joi.object({
    roleId: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
} 