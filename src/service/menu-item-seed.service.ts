import { Injectable, Logger } from '@nestjs/common';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { DEFAULT_MENU_ITEMS, MenuUtils, ExternalMenuData } from '@/domain/menu';

@Injectable()
export class MenuItemSeedService {
  private readonly logger = new Logger(MenuItemSeedService.name);

  constructor(
    private readonly menuItemDAO: MenuItemDAO,
  ) {}

  async seedDefaultMenuItems(userId: string): Promise<void> {
    try {
      this.logger.log('开始创建默认菜单项');

      // 检查是否已经存在菜单项
      const existingMenus = await this.menuItemDAO.findAll(userId);
      if (existingMenus.length > 0) {
        this.logger.log('菜单项已存在，跳过创建');
        return;
      }

      // 创建菜单项
      for (const menuItem of DEFAULT_MENU_ITEMS) {
        await this.menuItemDAO.create(menuItem, userId);
        this.logger.log(`创建菜单项: ${menuItem.title}`);
      }

      this.logger.log('默认菜单项创建完成');
    } catch (error) {
      this.logger.error('创建默认菜单项失败:', error);
      throw error;
    }
  }

  async seedMenuItemsFromData(menuData: ExternalMenuData[], userId: string): Promise<void> {
    try {
      this.logger.log('开始从数据创建菜单项');

      const menuItems = MenuUtils.generateMenuItemsFromData(menuData);

      // 创建菜单项
      for (const menuItem of menuItems) {
        await this.menuItemDAO.create(menuItem, userId);
        this.logger.log(`创建菜单项: ${menuItem.title}`);
      }

      this.logger.log('从数据创建菜单项完成');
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

      this.logger.log('清除所有菜单项完成');
    } catch (error) {
      this.logger.error('清除所有菜单项失败:', error);
      throw error;
    }
  }
} 