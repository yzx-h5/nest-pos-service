import { MenuItem } from '../domain/menu/menu-item.interface';
import { ExternalMenuData } from '../domain/menu/external-menu-data.interface';

// 菜单项工具函数
export class MenuUtils {
  /**
   * 从外部数据生成菜单项
   */
  static generateMenuItemsFromData(menuData: ExternalMenuData[]): MenuItem[] {
    const menuItems: MenuItem[] = [];
    let order = 1;

    for (const mainMenu of menuData) {
      // 创建主菜单
      const mainMenuItem: MenuItem = {
        id: `menu_${mainMenu.title.toLowerCase().replace(/\s+/g, '_')}`,
        title: mainMenu.title,
        path: mainMenu.path,
        componentPath: mainMenu.componentPath,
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
          const subMenuItem: MenuItem = {
            id: `menu_${mainMenu.title.toLowerCase().replace(/\s+/g, '_')}_${subMenu.title.toLowerCase().replace(/\s+/g, '_')}`,
            title: subMenu.title,
            path: subMenu.path,
            componentPath: subMenu.componentPath,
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

    return menuItems;
  }
}

