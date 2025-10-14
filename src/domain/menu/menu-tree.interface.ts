import { MenuItem } from './menu-item.interface';

// 菜单树结构接口
export interface MenuTreeItem extends MenuItem {
  subItems?: MenuTreeItem[];
}

