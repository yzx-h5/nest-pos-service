export enum Action {
  PRODUCT_CREATE = 'PRODUCT_CREATE',
  PRODUCT_COLLECT = 'PRODUCT_COLLECT',
  PRODUCT_CANCEL_COLLECT = 'PRODUCT_CANCEL_COLLECT',
  PRODUCT_DELETE = 'PRODUCT_DELETE',
  PRODUCT_FINDALL = 'PRODUCT_FINDALL',
  PRODUCT_GETBYID = 'PRODUCT_GETBYID',
  PRODUCT_UPDATE = 'PRODUCT_UPDATE',

  USER_ADD_COMPETENCE = 'USER_ADD_COMPETENCE',
  USER_CREATE = 'USER_CREATE',
  USER_DELETE = 'USER_DELETE',
  USER_DELETE_COMPETENCE = 'USER_DELETE_COMPETENCE',
  USER_FINDALL = 'USER_FINDALL',
  USER_GETBYID = 'USER_GETBYID',
  USER_UPDATE = 'USER_UPDATE',

  FILE_DELETE = 'FILE_DELETE',
  FILE_GET = 'FILE_GET',
  FILE_UPLOADDOCUMENT = 'FILE_UPLOADDOCUMENT',

  API_CREATE = 'API_CREATE',
  API_DELETE = 'API_DELETE',
  API_FINDALL = 'API_FINDALL',
  API_GETBYID = 'API_GETBYID',
  API_UPDATE = 'API_UPDATE',

  OPENAI_COMPLETIONS = 'OPENAI_COMPLETIONS'
}

// 权限翻译映射
export const ActionTranslations = {
  modules: {
    'PRODUCT': '产品',
    'USER': '用户',
    'FILE': '文件', 
    'API': 'API配置',
    'OPENAI': 'AI服务'
  },
  
  actions: {
    'CREATE': '创建',
    'DELETE': '删除',
    'UPDATE': '更新', 
    'FINDALL': '查询所有',
    'GETBYID': '根据ID查询',
    'GET': '获取',
    'UPLOADDOCUMENT': '上传文档',
    'ADD_COMPETENCE': '添加权限',
    'DELETE_COMPETENCE': '删除权限',
    'COLLECT': '收藏',
    'CANCEL_COLLECT': '取消收藏',
    'COMPLETIONS': '对话服务'
  },
  
  special: {
    'PRODUCT_COLLECT': '收藏产品',
    'PRODUCT_CANCEL_COLLECT': '取消收藏产品',
    'OPENAI_COMPLETIONS': 'AI对话'
  }
};

export class Article {
  actionName: string;
}

export class UserRole {
  role: string;
  uiSecItemList: [string];
}
