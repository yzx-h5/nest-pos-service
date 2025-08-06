import { Injectable } from '@nestjs/common';

import { UserDAO } from '@/db/service/user-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { ProductDAO } from '@/db/service/product-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { ApiDAO } from '@/db/service/api-dao';
import { StatsResponseType } from '@/domain/service/StatsResponseType';
import { MetricsService } from './metrics.service';

@Injectable()
export class StatsService {
  private startTime: number;

  constructor(
    private readonly userDAO: UserDAO,
    private readonly menuItemDAO: MenuItemDAO,
    private readonly productDAO: ProductDAO,
    private readonly roleDAO: RoleDAO,
    private readonly apiDAO: ApiDAO,
    private readonly metricsService: MetricsService,
  ) {
    this.startTime = Date.now();
  }

  async getStats(): Promise<StatsResponseType> {
    // 使用计时器记录数据库查询时间
    const timer = this.metricsService.createTimer();
    
    try {
      // 并行获取所有统计数据
      const [
        totalUsers,
        totalMenuItems,
        totalApis,
        totalProducts,
        totalRoles
      ] = await Promise.all([
        this.measureDbQuery('count', 'users', () => this.userDAO.count()),
        this.measureDbQuery('count', 'menu_items', () => this.menuItemDAO.count()),
        this.measureDbQuery('count', 'apis', () => this.apiDAO.count()),
        this.measureDbQuery('count', 'products', () => this.productDAO.count()),
        this.measureDbQuery('count', 'roles', () => this.roleDAO.count()),
      ]);

      // 计算活跃用户数（这里可以根据实际业务逻辑调整）
      // 暂时假设所有用户都是活跃的，可以后续根据需要修改
      const activeUsers = totalUsers;

      // 路由数量等于菜单项数量
      const totalRoutes = totalMenuItems;

      // 更新Prometheus指标
      this.metricsService.setActiveUsers(activeUsers);
      
      // 记录统计查询的总执行时间
      const duration = timer.end();
      this.metricsService.recordApiResponseTime('/stats', duration);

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
      // 记录错误指标
      const duration = timer.end();
      this.metricsService.recordApiResponseTime('/stats', duration);
      
      throw new Error(`获取统计数据失败: ${error.message}`);
    }
  }

  /**
   * 测量数据库查询时间的辅助方法
   */
  private async measureDbQuery<T>(
    operation: string, 
    collection: string, 
    queryFn: () => Promise<T>
  ): Promise<T> {
    const timer = this.metricsService.createTimer();
    
    try {
      const result = await queryFn();
      const duration = timer.end();
      this.metricsService.recordDbQueryDuration(operation, collection, duration);
      return result;
    } catch (error) {
      const duration = timer.end();
      this.metricsService.recordDbQueryDuration(operation, collection, duration);
      throw error;
    }
  }
} 