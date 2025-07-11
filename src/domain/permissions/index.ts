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
    apiPermissions: [
      ApiPermission.PRODUCT_CREATE,
      ApiPermission.PRODUCT_COLLECT,
      ApiPermission.PRODUCT_CANCEL_COLLECT,
      ApiPermission.PRODUCT_DELETE,
      ApiPermission.PRODUCT_FINDALL,
      ApiPermission.PRODUCT_GETBYID,
      ApiPermission.PRODUCT_UPDATE,
      ApiPermission.USER_ADD_COMPETENCE,
      ApiPermission.USER_CREATE,
      ApiPermission.USER_DELETE,
      ApiPermission.USER_DELETE_COMPETENCE,
      ApiPermission.USER_FINDALL,
      ApiPermission.USER_GETBYID,
      ApiPermission.USER_UPDATE,
      ApiPermission.FILE_DELETE,
      ApiPermission.FILE_GET,
      ApiPermission.FILE_UPLOADDOCUMENT,
      ApiPermission.API_CREATE,
      ApiPermission.API_DELETE,
      ApiPermission.API_FINDALL,
      ApiPermission.API_GETBYID,
      ApiPermission.API_UPDATE,
      ApiPermission.ROLE_CREATE,
      ApiPermission.ROLE_DELETE,
      ApiPermission.ROLE_BATCH_DELETE,
      ApiPermission.ROLE_FINDALL,
      ApiPermission.ROLE_GETBYID,
      ApiPermission.ROLE_UPDATE,
      ApiPermission.MENU_CREATE,
      ApiPermission.MENU_DELETE,
      ApiPermission.MENU_FINDALL,
      ApiPermission.MENU_GETBYID,
      ApiPermission.MENU_UPDATE,
      ApiPermission.OPENAI_COMPLETIONS,
    ],
    routePermissions: [
      RoutePermission.DASHBOARD,
      RoutePermission.DASHBOARD_STATS,
      RoutePermission.DASHBOARD_PRODUCT_LIST,
      RoutePermission.DASHBOARD_MY_PRODUCT_LIST,
      RoutePermission.DASHBOARD_COLLECT_PRODUCT_LIST,
      RoutePermission.DASHBOARD_AI_DETAIL,
      RoutePermission.DASHBOARD_PDF_DETAIL,
      RoutePermission.DASHBOARD_MAP_DETAIL,
      RoutePermission.AUTH,
      RoutePermission.DASHBOARD_API,
      RoutePermission.DASHBOARD_ACCESS,
      RoutePermission.DASHBOARD_FILE_MANAGEMENT,
      RoutePermission.DASHBOARD_MENU_MANAGEMENT,
    ],
    status: 'active',
  },
  {
    id: 'role_002',
    roleName: '管理员',
    roleCode: RoleCode.ADMIN,
    description: '具有管理权限的管理员角色',
    apiPermissions: [
      ApiPermission.PRODUCT_CREATE,
      ApiPermission.PRODUCT_COLLECT,
      ApiPermission.PRODUCT_CANCEL_COLLECT,
      ApiPermission.PRODUCT_DELETE,
      ApiPermission.PRODUCT_FINDALL,
      ApiPermission.PRODUCT_GETBYID,
      ApiPermission.PRODUCT_UPDATE,
      ApiPermission.USER_FINDALL,
      ApiPermission.USER_GETBYID,
      ApiPermission.USER_UPDATE,
      ApiPermission.FILE_DELETE,
      ApiPermission.FILE_GET,
      ApiPermission.FILE_UPLOADDOCUMENT,
      ApiPermission.API_FINDALL,
      ApiPermission.ROLE_FINDALL,
      ApiPermission.ROLE_GETBYID,
      ApiPermission.OPENAI_COMPLETIONS,
    ],
    routePermissions: [
      RoutePermission.DASHBOARD,
      RoutePermission.DASHBOARD_STATS,
      RoutePermission.DASHBOARD_PRODUCT_LIST,
      RoutePermission.DASHBOARD_MY_PRODUCT_LIST,
      RoutePermission.DASHBOARD_COLLECT_PRODUCT_LIST,
      RoutePermission.DASHBOARD_AI_DETAIL,
      RoutePermission.DASHBOARD_PDF_DETAIL,
      RoutePermission.DASHBOARD_MAP_DETAIL,
      RoutePermission.AUTH,
      RoutePermission.DASHBOARD_API,
      RoutePermission.DASHBOARD_ACCESS,
      RoutePermission.DASHBOARD_FILE_MANAGEMENT,
    ],
    status: 'active',
  },
  {
    id: 'role_003',
    roleName: '普通用户',
    roleCode: RoleCode.USER,
    description: '普通用户角色，具有基本操作权限',
    apiPermissions: [
      ApiPermission.PRODUCT_COLLECT,
      ApiPermission.PRODUCT_CANCEL_COLLECT,
      ApiPermission.PRODUCT_FINDALL,
      ApiPermission.PRODUCT_GETBYID,
      ApiPermission.USER_GETBYID,
      ApiPermission.USER_UPDATE,
      ApiPermission.FILE_GET,
      ApiPermission.FILE_UPLOADDOCUMENT,
      ApiPermission.OPENAI_COMPLETIONS,
    ],
    routePermissions: [
      RoutePermission.DASHBOARD,
      RoutePermission.DASHBOARD_STATS,
      RoutePermission.DASHBOARD_PRODUCT_LIST,
      RoutePermission.DASHBOARD_MY_PRODUCT_LIST,
      RoutePermission.DASHBOARD_COLLECT_PRODUCT_LIST,
      RoutePermission.DASHBOARD_AI_DETAIL,
      RoutePermission.DASHBOARD_PDF_DETAIL,
      RoutePermission.DASHBOARD_MAP_DETAIL,
    ],
    status: 'active',
  },
  {
    id: 'role_004',
    roleName: '访客',
    roleCode: RoleCode.GUEST,
    description: '访客角色，只具有查看权限',
    apiPermissions: [
      ApiPermission.PRODUCT_FINDALL,
      ApiPermission.PRODUCT_GETBYID,
      ApiPermission.USER_GETBYID,
    ],
    routePermissions: [
      RoutePermission.DASHBOARD,
      RoutePermission.DASHBOARD_STATS,
      RoutePermission.DASHBOARD_PRODUCT_LIST,
    ],
    status: 'active',
  },
]; 