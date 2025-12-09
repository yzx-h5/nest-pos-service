import { Injectable, Logger } from '@nestjs/common';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { MenuUtils, ExternalMenuData } from '@/domain/menu';

@Injectable()
export class MenuItemSeedService {
  private readonly logger = new Logger(MenuItemSeedService.name);

  constructor(
    private readonly menuItemDAO: MenuItemDAO,
  ) {}

  async seedMenuItemsFromData(menuData: ExternalMenuData[], userId: string): Promise<void> {
    try {
      const menuItems = MenuUtils.generateMenuItemsFromData(menuData);
      for (const menuItem of menuItems) {
        await this.menuItemDAO.create(menuItem, userId);
      }
    } catch (error) {
      this.logger.error('从数据创建菜单项失败:', error);
      throw error;
    }
  }

  async seedDefaultRoute(): Promise<void> {
    try {
      const dashboardPath = 'dashboard';
      const defaultPath = 'dashboard/route-management';
      const dashboardExisting = await this.menuItemDAO.findByPath(dashboardPath);
      if (!dashboardExisting) {
        await this.menuItemDAO.create({
          id: 'menu_dashboard',
          title: '仪表盘',
          path: dashboardPath,
          componentPath: '/dashboard',
          icon: 'DashboardOutlined',
          parentId: null,
          level: 1,
          order: 1,
          isActive: true,
          status: 'active',
        });
      }
      const routeManagementExisting = await this.menuItemDAO.findByPath(defaultPath);
      if (!routeManagementExisting) {
        await this.menuItemDAO.create(
          {
            id: 'menu_route_management',
            title: '路由管理',
            path: defaultPath,
            componentPath: '/components/route-management',
            icon: 'ClusterOutlined',
            parentId: 'menu_dashboard',
            level: 2,
            order: 1,
            isActive: true,
            status: 'active',
          },
          undefined,
        );
      }
    } catch (error) {}
  }

  async clearAllMenuItems(userId: string): Promise<void> {
    try {
      this.logger.log('开始清除所有菜单项');

      const allMenus = await this.menuItemDAO.findAll(userId);
      const allIds = allMenus.map(menu => menu.id);

      if (allIds.length > 0) {
        await this.menuItemDAO.batchDelete(allIds, userId);
        this.logger.log(`清除了 ${allIds.length} 个菜单项`);
      }
    } catch (error) {
      this.logger.error('清除所有菜单项失败:', error);
      throw error;
    }
  }
} 