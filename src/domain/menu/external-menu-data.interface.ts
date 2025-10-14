// 外部菜单数据结构接口（用于从外部数据源导入）
export interface ExternalMenuData {
  title: string;
  path: string;
  componentPath: string;
  icon: string;
  subItems?: Array<{
    title: string;
    path: string;
    componentPath: string;
    icon: string;
  }>;
}

