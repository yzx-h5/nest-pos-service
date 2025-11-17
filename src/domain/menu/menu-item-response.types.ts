import { MenuItemModel } from './menu-item.model';
import { MenuTreeItem } from './menu-tree.interface';

// 创建菜单项响应
export interface CreateMenuItemResponse extends MenuItemModel {}

// 获取菜单项响应
export type GetMenuItemResponse = MenuItemModel | null;

// 更新菜单项响应
export type UpdateMenuItemResponse = MenuItemModel | null;

// 删除菜单项响应
export interface DeleteMenuItemResponse {
  id: string;
}

// 批量删除菜单项响应
export interface BatchDeleteMenuItemResponse {
  deletedCount: number;
  ids: string[];
}

// 分页查询菜单项响应
export interface QueryMenuItemResponse {
  total: number;
  page: number;
  pageSize: number;
  records: MenuItemModel[];
  filters?: Record<string, unknown>;
}

// 查询所有菜单项响应
export type FindAllMenuItemResponse = MenuItemModel[];

// 获取菜单树响应
export type GetMenuTreeResponse = MenuTreeItem[];

// 获取菜单项统计响应
export interface GetMenuItemStatsResponse {
  total: number;
  activeCount: number;
  level1Count: number;
  level2Count: number;
}

