import { Injectable } from '@nestjs/common';

import { UserDAO } from '@/db/service/user-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { ProductDAO } from '@/db/service/product-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { ApiDAO } from '@/db/service/api-dao';
import { StatsResponseType } from '@/domain/service/StatsResponseType';

@Injectable()
export class StatsService {
  private startTime: number;

  constructor(
    private readonly userDAO: UserDAO,
    private readonly menuItemDAO: MenuItemDAO,
    private readonly productDAO: ProductDAO,
    private readonly roleDAO: RoleDAO,
    private readonly apiDAO: ApiDAO,
  ) {
    this.startTime = Date.now();
  }

  async getStats(): Promise<StatsResponseType> {
    try {
      // 并行获取所有统计数据
      const [
        totalUsers,
        totalMenuItems,
        totalApis,
        totalProducts,
        totalRoles
      ] = await Promise.all([
        this.userDAO.count(),
        this.menuItemDAO.count(),
        this.apiDAO.count(),
        this.productDAO.count(),
        this.roleDAO.count()
      ]);

      // 计算活跃用户数（这里可以根据实际业务逻辑调整）
      // 暂时假设所有用户都是活跃的，可以后续根据需要修改
      const activeUsers = totalUsers;

      // 路由数量等于菜单项数量
      const totalRoutes = totalMenuItems;

      return {
        totalUsers,
        activeUsers,
        totalRoutes,
        totalApis,
        totalMenuItems,
        totalProducts,
        totalRoles,
        uptime: Date.now() - this.startTime,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      throw new Error(`获取统计数据失败: ${error.message}`);
    }
  }
} 