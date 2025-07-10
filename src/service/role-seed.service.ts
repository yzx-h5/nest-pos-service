import { Injectable, Logger } from '@nestjs/common';
import { RoleDAO } from '@/db/service/role-dao';

@Injectable()
export class RoleSeedService {
  private readonly logger = new Logger(RoleSeedService.name);

  constructor(
    private readonly roleDAO: RoleDAO
  ) {}

  async seedDefaultRoles(): Promise<void> {
    try {
      // 检查是否已有角色数据
      const existingRoles = await this.roleDAO.findAllActive();
      if (existingRoles.length > 0) {
        this.logger.log('角色数据已存在，跳过种子数据初始化');
        return;
      }

      // 默认角色数据
      const defaultRoles = [
        {
          id: 'role_001',
          roleName: '超级管理员',
          roleCode: 'SUPER_ADMIN',
          description: '拥有系统所有权限的超级管理员',
          apiPermissions: [
            'PRODUCT_CREATE',
            'PRODUCT_COLLECT', 
            'PRODUCT_CANCEL_COLLECT',
            'PRODUCT_DELETE',
            'PRODUCT_FINDALL',
            'PRODUCT_GETBYID',
            'PRODUCT_UPDATE',
            'USER_ADD_COMPETENCE',
            'USER_CREATE',
            'USER_DELETE',
            'USER_DELETE_COMPETENCE',
            'USER_FINDALL',
            'USER_GETBYID',
            'USER_UPDATE',
            'FILE_DELETE',
            'FILE_GET',
            'FILE_UPLOADDOCUMENT',
            'API_CREATE',
            'API_DELETE',
            'API_FINDALL',
            'API_GETBYID',
            'API_UPDATE',
            'ROLE_CREATE',
            'ROLE_DELETE',
            'ROLE_BATCH_DELETE',
            'ROLE_FINDALL',
            'ROLE_GETBYID',
            'ROLE_UPDATE',
            'MENU_CREATE',
            'MENU_DELETE',
            'MENU_FINDALL',
            'MENU_GETBYID',
            'MENU_UPDATE',
            'OPENAI_COMPLETIONS'
          ],
          routePermissions: [
            '/dashboard',
            '/products',
            '/products/create',
            '/products/edit',
            '/users',
            '/users/create',
            '/users/edit',
            '/roles',
            '/roles/create',
            '/roles/edit',
            '/files',
            '/settings',
            '/api-config',
            '/menus',
            '/ai-chat'
          ],
          status: 'active'
        },
        {
          id: 'role_002',
          roleName: '管理员',
          roleCode: 'ADMIN',
          description: '具有管理权限的管理员角色',
          apiPermissions: [
            'PRODUCT_CREATE',
            'PRODUCT_COLLECT',
            'PRODUCT_CANCEL_COLLECT',
            'PRODUCT_DELETE',
            'PRODUCT_FINDALL',
            'PRODUCT_GETBYID',
            'PRODUCT_UPDATE',
            'USER_FINDALL',
            'USER_GETBYID',
            'USER_UPDATE',
            'FILE_DELETE',
            'FILE_GET',
            'FILE_UPLOADDOCUMENT',
            'API_FINDALL',
            'ROLE_FINDALL',
            'ROLE_GETBYID',
            'OPENAI_COMPLETIONS'
          ],
          routePermissions: [
            '/dashboard',
            '/products',
            '/products/create',
            '/products/edit',
            '/users',
            '/roles',
            '/files',
            '/api-config',
            '/ai-chat'
          ],
          status: 'active'
        },
        {
          id: 'role_003',
          roleName: '普通用户',
          roleCode: 'USER',
          description: '普通用户角色，具有基本操作权限',
          apiPermissions: [
            'PRODUCT_COLLECT',
            'PRODUCT_CANCEL_COLLECT',
            'PRODUCT_FINDALL',
            'PRODUCT_GETBYID',
            'USER_GETBYID',
            'USER_UPDATE',
            'FILE_GET',
            'FILE_UPLOADDOCUMENT',
            'OPENAI_COMPLETIONS'
          ],
          routePermissions: [
            '/dashboard',
            '/products',
            '/files',
            '/ai-chat'
          ],
          status: 'active'
        },
        {
          id: 'role_004',
          roleName: '访客',
          roleCode: 'GUEST',
          description: '访客角色，只具有查看权限',
          apiPermissions: [
            'PRODUCT_FINDALL',
            'PRODUCT_GETBYID',
            'USER_GETBYID'
          ],
          routePermissions: [
            '/dashboard',
            '/products'
          ],
          status: 'active'
        }
      ];

      // 创建默认角色
      for (const role of defaultRoles) {
        try {
          await this.roleDAO.create({
            ...role,
            createdTime: new Date(),
            updateTime: new Date()
          });
          this.logger.log(`✅ 创建默认角色: ${role.roleName}`);
        } catch (error) {
          this.logger.error(`❌ 创建角色失败 ${role.roleName}:`, error.message);
        }
      }

      this.logger.log('🎉 角色种子数据初始化完成');
    } catch (error) {
      this.logger.error('❌ 角色种子数据初始化失败:', error);
    }
  }
} 