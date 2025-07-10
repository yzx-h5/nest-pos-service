import { Injectable, Logger } from '@nestjs/common';
import { MenuItemDAO } from '@/db/service/menu-item-dao';

@Injectable()
export class MenuItemSeedService {
  private readonly logger = new Logger(MenuItemSeedService.name);

  constructor(
    private readonly menuItemDAO: MenuItemDAO,
  ) {}

  async seedDefaultMenuItems(userId: string): Promise<void> {
    try {
      this.logger.log('开始创建默认菜单项');

      // 根据你提供的菜单数据创建种子数据
      const menuItems = [
        // Dashboard 主菜单
        {
          id: 'menu_dashboard',
          title: 'Dashboard',
          path: '/dashboard',
          icon: 'appsOutline',
          parentId: null,
          level: 1,
          order: 1,
          isActive: true,
        },
        // Dashboard 子菜单
        {
          id: 'menu_dashboard_home',
          title: 'Home',
          path: '/dashboard/stats',
          icon: 'barChartOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 1,
          isActive: true,
        },
        {
          id: 'menu_dashboard_public',
          title: 'Public',
          path: '/dashboard/product-list',
          icon: 'homeOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 2,
          isActive: true,
        },
        {
          id: 'menu_dashboard_person',
          title: 'Person',
          path: '/dashboard/my-product-list',
          icon: 'personOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 3,
          isActive: true,
        },
        {
          id: 'menu_dashboard_collect',
          title: 'Collect',
          path: '/dashboard/collect-product-list',
          icon: 'heartOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 4,
          isActive: true,
        },
        {
          id: 'menu_dashboard_chat',
          title: 'Chat',
          path: '/dashboard/ai-detail',
          icon: 'sparklesOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 5,
          isActive: true,
        },
        {
          id: 'menu_dashboard_pdf',
          title: 'Pdf',
          path: '/dashboard/pdf-detail',
          icon: 'syncOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 6,
          isActive: true,
        },
        {
          id: 'menu_dashboard_map',
          title: 'Map',
          path: '/dashboard/map-detail',
          icon: 'earthOutline',
          parentId: 'menu_dashboard',
          level: 2,
          order: 7,
          isActive: true,
        },
        // Auth 主菜单
        {
          id: 'menu_auth',
          title: 'Auth',
          path: '/auth',
          icon: 'shieldOutline',
          parentId: null,
          level: 1,
          order: 2,
          isActive: true,
        },
        // Auth 子菜单
        {
          id: 'menu_auth_api',
          title: 'Api',
          path: '/dashboard/api',
          icon: 'shuffleOutline',
          parentId: 'menu_auth',
          level: 2,
          order: 1,
          isActive: true,
        },
        {
          id: 'menu_auth_user',
          title: 'User',
          path: '/dashboard/access',
          icon: 'peopleOutline',
          parentId: 'menu_auth',
          level: 2,
          order: 2,
          isActive: true,
        },
        {
          id: 'menu_auth_files',
          title: 'Files',
          path: '/dashboard/file-management',
          icon: 'folderOutline',
          parentId: 'menu_auth',
          level: 2,
          order: 3,
          isActive: true,
        },
        // 新增菜单项管理
        {
          id: 'menu_auth_menu',
          title: 'Menu',
          path: '/dashboard/menu-management',
          icon: 'menuOutline',
          parentId: 'menu_auth',
          level: 2,
          order: 4,
          isActive: true,
        },
      ];

      // 检查是否已经存在菜单项
      const existingMenus = await this.menuItemDAO.findAll(userId);
      if (existingMenus.length > 0) {
        this.logger.log('菜单项已存在，跳过创建');
        return;
      }

      // 创建菜单项
      for (const menuItem of menuItems) {
        await this.menuItemDAO.create(menuItem, userId);
        this.logger.log(`创建菜单项: ${menuItem.title}`);
      }

      this.logger.log('✅ 默认菜单项创建完成');
    } catch (error) {
      this.logger.error('❌ 创建默认菜单项失败:', error);
      throw error;
    }
  }

  async seedMenuItemsFromData(menuData: any[], userId: string): Promise<void> {
    try {
      this.logger.log('开始从数据创建菜单项');

      const menuItems = [];
      let order = 1;

      for (const mainMenu of menuData) {
        // 创建主菜单
        const mainMenuItem = {
          id: `menu_${mainMenu.title.toLowerCase().replace(/\s+/g, '_')}`,
          title: mainMenu.title,
          path: mainMenu.path,
          icon: mainMenu.icon,
          parentId: null,
          level: 1,
          order: order++,
          isActive: true,
        };
        menuItems.push(mainMenuItem);

        // 创建子菜单
        if (mainMenu.subItems && mainMenu.subItems.length > 0) {
          let subOrder = 1;
          for (const subMenu of mainMenu.subItems) {
            const subMenuItem = {
              id: `menu_${mainMenu.title.toLowerCase().replace(/\s+/g, '_')}_${subMenu.title.toLowerCase().replace(/\s+/g, '_')}`,
              title: subMenu.title,
              path: subMenu.path,
              icon: subMenu.icon,
              parentId: mainMenuItem.id,
              level: 2,
              order: subOrder++,
              isActive: true,
            };
            menuItems.push(subMenuItem);
          }
        }
      }

      // 创建菜单项
      for (const menuItem of menuItems) {
        await this.menuItemDAO.create(menuItem, userId);
        this.logger.log(`创建菜单项: ${menuItem.title}`);
      }

      this.logger.log('✅ 从数据创建菜单项完成');
    } catch (error) {
      this.logger.error('❌ 从数据创建菜单项失败:', error);
      throw error;
    }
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

      this.logger.log('✅ 清除所有菜单项完成');
    } catch (error) {
      this.logger.error('❌ 清除所有菜单项失败:', error);
      throw error;
    }
  }
} 