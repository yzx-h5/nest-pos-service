// 菜单项基本接口
export interface MenuItem {
  id: string;
  title: string;
  path: string;
  componentPath: string;
  icon?: string;
  parentId?: string | null;
  level?: number;
  order?: number;
  isActive?: boolean;
}

