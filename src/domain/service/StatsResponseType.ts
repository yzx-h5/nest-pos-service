import { ApiProperty } from '@nestjs/swagger';

export class StatsResponseType {
  @ApiProperty({
    description: '用户总数',
    example: 100,
  })
  totalUsers: number;

  @ApiProperty({
    description: '活跃用户数',
    example: 80,
  })
  activeUsers: number;

  @ApiProperty({
    description: '路由总数',
    example: 30,
  })
  totalRoutes: number;

  @ApiProperty({
    description: 'API总数',
    example: 25,
  })
  totalApis: number;

  @ApiProperty({
    description: '菜单项总数',
    example: 50,
  })
  totalMenuItems: number;

  @ApiProperty({
    description: '产品总数',
    example: 200,
  })
  totalProducts: number;

  @ApiProperty({
    description: '角色总数',
    example: 5,
  })
  totalRoles: number;

  @ApiProperty({
    description: '系统运行时间（毫秒）',
    example: 3600000,
  })
  uptime: number;

  @ApiProperty({
    description: '数据最后更新时间',
    example: '2024-01-01T00:00:00.000Z',
  })
  lastUpdated: string;
} 