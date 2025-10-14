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
      this.logger.log('开始从数据创建菜单项');

      const menuItems = MenuUtils.generateMenuItemsFromData(menuData);

      // 创建菜单项
      for (const menuItem of menuItems) {
        await this.menuItemDAO.create(menuItem, userId);
        this.logger.log(`创建菜单项: ${menuItem.title}`);
      }
    } catch (error) {
      this.logger.error('从数据创建菜单项失败:', error);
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
    } catch (error) {
      this.logger.error('清除所有菜单项失败:', error);
      throw error;
    }
  }
} 