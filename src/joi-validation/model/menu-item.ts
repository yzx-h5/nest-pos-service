import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';

export class MenuItemModel {
  @ApiProperty({
    description: '菜单项 ID (自动生成)',
    example: 'menu_001',
    required: false,
  })
  id?: string;

  @ApiProperty({
    description: '菜单标题',
    example: 'Dashboard',
  })
  title: string;

  @ApiProperty({
    description: '菜单路径',
    example: '/dashboard',
  })
  path: string;

  @ApiProperty({
    description: '组件路径',
    example: '@/pages/Dashboard',
  })
  componentPath: string;

  @ApiProperty({
    description: '菜单图标',
    example: 'appsOutline',
    required: false,
  })
  icon?: string;

  @ApiProperty({
    description: '父级菜单 ID',
    example: 'menu_parent_001',
    required: false,
  })
  parentId?: string;

  @ApiProperty({
    description: '菜单层级',
    example: 1,
    required: false,
  })
  level?: number;

  @ApiProperty({
    description: '菜单排序',
    example: 0,
    required: false,
  })
  order?: number;

  @ApiProperty({
    description: '是否激活',
    example: true,
    required: false,
  })
  isActive?: boolean;

  static schema = Joi.object({
    id: Joi.string().optional(),
    title: Joi.string().required(),
    path: Joi.string().required(),
    componentPath: Joi.string().required(),
    icon: Joi.string().allow('', null).optional(),
    parentId: Joi.string().allow('', null).optional(),
    level: Joi.number().allow(null).optional(),
    order: Joi.number().allow(null).optional(),
    isActive: Joi.boolean().default(true),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class MenuItemUpdateModel {
  @ApiProperty({
    description: '菜单项 ID',
    example: 'xxxxxxxxx',
  })
  _id: string;

  @ApiProperty({
    description: '菜单项 key',
    example: 'menu_001',
  })
  id: string;

  @ApiProperty({
    description: '菜单标题',
    example: 'Dashboard',
    required: false,
  })
  title?: string;

  @ApiProperty({
    description: '菜单路径',
    example: '/dashboard',
    required: false,
  })
  path?: string;

  @ApiProperty({
    description: '组件路径',
    example: '@/pages/Dashboard',
    required: false,
  })
  componentPath?: string;

  @ApiProperty({
    description: '菜单图标',
    example: 'appsOutline',
    required: false,
  })
  icon?: string;

  @ApiProperty({
    description: '父级菜单 ID',
    example: 'menu_parent_001',
    required: false,
  })
  parentId?: string;

  @ApiProperty({
    description: '菜单层级',
    example: 1,
    required: false,
  })
  level?: number;

  @ApiProperty({
    description: '菜单排序',
    example: 0,
    required: false,
  })
  order?: number;

  @ApiProperty({
    description: '是否激活',
    example: true,
    required: false,
  })
  isActive?: boolean;

  static schema = Joi.object({
    _id: Joi.string().required(),
    id: Joi.string().optional(),
    title: Joi.string().optional(),
    path: Joi.string().optional(),
    componentPath: Joi.string().optional(),
    icon: Joi.string().allow('', null).optional(),
    parentId: Joi.string().allow('', null).optional(),
    level: Joi.number().allow(null).optional(),
    order: Joi.number().allow(null).optional(),
    isActive: Joi.boolean().optional(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}

export class GetMenuItemByIdModel {
  @ApiProperty({
    description: '菜单项 ID',
    example: 'menu_001',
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

export class DeleteMenuItemModel {
  @ApiProperty({
    description: '菜单项 ID',
    example: 'menu_001',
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

export class BatchDeleteMenuItemModel {
  @ApiProperty({
    description: '菜单项 ID 列表',
    example: ['menu_001', 'menu_002'],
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

export class UpdateMenuItemOrderModel {
  @ApiProperty({
    description: '菜单项 ID',
    example: 'menu_001',
  })
  id: string;

  @ApiProperty({
    description: '菜单排序',
    example: 0,
  })
  order: number;

  static schema = Joi.object({
    id: Joi.string().required(),
    order: Joi.number().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
} 