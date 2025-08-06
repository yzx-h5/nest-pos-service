// 菜单项基本接口
export interface MenuItem {
  id: string;
  title: string;
  path: string;
  icon?: string;
  parentId?: string | null;
  level?: number;
  order?: number;
  isActive?: boolean;
}

// 菜单树结构接口
export interface MenuTreeItem extends MenuItem {
  subItems?: MenuTreeItem[];
}

// 外部菜单数据结构接口（用于从外部数据源导入）
export interface ExternalMenuData {
  title: string;
  path: string;
  icon: string;
  subItems?: Array<{
    title: string;
    path: string;
    icon: string;
  }>;
}

// 默认菜单项数据
export const DEFAULT_MENU_ITEMS: MenuItem[] = [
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