export enum ApiPermission {
  // Product permissions
  PRODUCT_CREATE = 'PRODUCT_CREATE',
  PRODUCT_COLLECT = 'PRODUCT_COLLECT',
  PRODUCT_CANCEL_COLLECT = 'PRODUCT_CANCEL_COLLECT',
  PRODUCT_DELETE = 'PRODUCT_DELETE',
  PRODUCT_FINDALL = 'PRODUCT_FINDALL',
  PRODUCT_GETBYID = 'PRODUCT_GETBYID',
  PRODUCT_UPDATE = 'PRODUCT_UPDATE',

  // User permissions
  USER_ADD_COMPETENCE = 'USER_ADD_COMPETENCE',
  USER_CREATE = 'USER_CREATE',
  USER_DELETE = 'USER_DELETE',
  USER_DELETE_COMPETENCE = 'USER_DELETE_COMPETENCE',
  USER_FINDALL = 'USER_FINDALL',
  USER_GETBYID = 'USER_GETBYID',
  USER_UPDATE = 'USER_UPDATE',

  // File permissions
  FILE_DELETE = 'FILE_DELETE',
  FILE_GET = 'FILE_GET',
  FILE_UPLOADDOCUMENT = 'FILE_UPLOADDOCUMENT',

  // API permissions
  API_CREATE = 'API_CREATE',
  API_DELETE = 'API_DELETE',
  API_FINDALL = 'API_FINDALL',
  API_GETBYID = 'API_GETBYID',
  API_UPDATE = 'API_UPDATE',

  // Role permissions
  ROLE_CREATE = 'ROLE_CREATE',
  ROLE_DELETE = 'ROLE_DELETE',
  ROLE_BATCH_DELETE = 'ROLE_BATCH_DELETE',
  ROLE_FINDALL = 'ROLE_FINDALL',
  ROLE_GETBYID = 'ROLE_GETBYID',
  ROLE_UPDATE = 'ROLE_UPDATE',

  // Menu permissions
  MENU_CREATE = 'MENU_CREATE',
  MENU_DELETE = 'MENU_DELETE',
  MENU_FINDALL = 'MENU_FINDALL',
  MENU_GETBYID = 'MENU_GETBYID',
  MENU_UPDATE = 'MENU_UPDATE',

  // OpenAI permissions
  OPENAI_COMPLETIONS = 'OPENAI_COMPLETIONS',
}

export enum RoutePermission {
  DASHBOARD = '/dashboard',
  DASHBOARD_STATS = '/dashboard/stats',
  DASHBOARD_PRODUCT_LIST = '/dashboard/product-list',
  DASHBOARD_MY_PRODUCT_LIST = '/dashboard/my-product-list',
  DASHBOARD_COLLECT_PRODUCT_LIST = '/dashboard/collect-product-list',
  DASHBOARD_AI_DETAIL = '/dashboard/ai-detail',
  DASHBOARD_PDF_DETAIL = '/dashboard/pdf-detail',
  DASHBOARD_MAP_DETAIL = '/dashboard/map-detail',
  AUTH = '/auth',
  DASHBOARD_API = '/dashboard/api',
  DASHBOARD_ACCESS = '/dashboard/access',
  DASHBOARD_FILE_MANAGEMENT = '/dashboard/file-management',
  DASHBOARD_MENU_MANAGEMENT = '/dashboard/menu-management',
}

export enum RoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  USER = 'USER',
  GUEST = 'GUEST',
}

export interface RoleConfig {
  id: string;
  roleName: string;
  roleCode: RoleCode;
  description: string;
  apiPermissions: ApiPermission[];
  routePermissions: RoutePermission[];
  status: 'active' | 'inactive';
}

export const DEFAULT_ROLES: RoleConfig[] = [
  {
    id: 'role_001',
    roleName: '超级管理员',
    roleCode: RoleCode.SUPER_ADMIN,
    description: '拥有系统所有权限的超级管理员',
    apiPermissions: [],
    routePermissions: [],
    status: 'active',
  },
  {
    id: 'role_002',
    roleName: '管理员',
    roleCode: RoleCode.ADMIN,
    description: '具有管理权限的管理员角色',
    apiPermissions: [],
    routePermissions: [],
    status: 'active',
  },
  {
    id: 'role_003',
    roleName: '普通用户',
    roleCode: RoleCode.USER,
    description: '普通用户角色，具有基本操作权限',
    apiPermissions: [],
    routePermissions: [],
    status: 'active',
  },
  {
    id: 'role_004',
    roleName: '访客',
    roleCode: RoleCode.GUEST,
    description: '访客角色，只具有查看权限',
    apiPermissions: [],
    routePermissions: [],
    status: 'active',
  },
]; 