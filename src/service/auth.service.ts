import { Request, Response } from 'express';
import { get, isEmpty, pick, set } from 'lodash';
import * as uuid from 'uuid';
import { Injectable, Logger } from '@nestjs/common';

import { JwtAuthService } from './jwt.auth.service';
import { RedisService } from './redis.service';
import { ApolloConfigService } from '@/service/apollo.service';
import { RegistrationError } from '@/error/common.error';
import { EmailManager } from '@/manager/email-manager';
import {
  comparePasswords,
  checkCaptcha,
  decryptPassword,
  generateUniqueAccount,
  getJwtUserInfo,
  getJWT,
  hashPassword,
  handleResponse,
} from '@/utils/common';
import { UserDAO } from '@/db/service/user-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { RoleDAO } from '@/db/service/role-dao';
import { LoginModel } from '@/joi-validation/model/login';
import { EmailModel } from '@/joi-validation/model/send-email';
import { RegisterModel } from '@/joi-validation/model/register';
import { EmailLoginModel } from '@/joi-validation/model/email-login';
import { UserModel } from '@/joi-validation/model';
import { RetrievePasswordModel } from '@/joi-validation/model/retrieve-password';
import { DEFAULT_ROLES } from '@/domain/permissions';

@Injectable()
export class AuthService extends EmailManager {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtAuthService: JwtAuthService,
    private readonly redisService: RedisService,
    private readonly userDAO: UserDAO,
    private readonly userRoleDAO: UserRoleDAO,
    private readonly menuItemDAO: MenuItemDAO,
    private readonly roleDAO: RoleDAO,
    private readonly configService: ApolloConfigService
  ) {
    super(configService);
  }

  // 修复角色配置的方法
  async fixRoleConfiguration(): Promise<void> {
    try {
      this.logger.log('开始修复角色配置...');
      
      for (const defaultRole of DEFAULT_ROLES) {
        const existingRole = await this.roleDAO.findByRoleCode(defaultRole.roleCode);
        
        if (existingRole) {
          // 更新现有角色的权限配置
          await this.roleDAO.updateById(existingRole.id, {
            apiPermissions: defaultRole.apiPermissions,
            routePermissions: defaultRole.routePermissions,
            updateTime: new Date()
          });
          
          this.logger.log(`已更新角色 ${defaultRole.roleName} 的权限配置`);
        } else {
          // 创建新角色
          await this.roleDAO.create({
            ...defaultRole,
            createdTime: new Date(),
            updateTime: new Date()
          });
          
          this.logger.log(`已创建新角色 ${defaultRole.roleName}`);
        }
      }
      
      this.logger.log('角色配置修复完成');
    } catch (error) {
      this.logger.error('修复角色配置失败:', error.message);
      throw error;
    }
  }
  
  async sendEmail (body: EmailModel): Promise<any> {
    try {
      const { email } = body;
      const key = uuid.v4();
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      this.logger.debug(`发送验证码: ${code} 到 ${email}`);
      await this.sendEmailHttp('/sendEmail', { title: 'Verification Code', message: `Your verification code is: ${code}`, email });
      const config = await this.configService.getApolloConfig();
      await this.redisService.setKeyWithExpiration(email + key, code, Number(config.codeTimeout));
      return key;
    } catch (error) {
      throw new RegistrationError(error.message);
    }
  }

  async createUser (body: RegisterModel): Promise<any> {
      const { email, code, sessionID, password: bodyPassword } = body;
      const password = await decryptPassword(bodyPassword);
      const redisCode = await this.redisService.get(email + sessionID);
      await checkCaptcha(redisCode, code);
      const username = await generateUniqueAccount();
      const dbUser = await this.userDAO.getByEmail(body);
      if (dbUser) {
        throw new RegistrationError('Email already registered');
      }
      const result = await this.userDAO.create({
        email,
        username,
        password: await hashPassword(password),
      });
      
      if (result && result._id) {
        await this.assignDefaultRole(result._id.toString());
      }
      
      return result;
  }

  async register (body: RegisterModel, res: Response): Promise<any> {
    try {
      const { email } = body;
      const userData = await this.createUser(body);
      
      const userId = typeof userData._id === 'string' ? userData._id : userData._id.toString();
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId)
      ]);

      const data = {
        ...userData,
        email,
        permissions: userPermissions,
        routes: routeTree
      };

      const token = await this.generateToken(data);
      res.header('Authorization', `Bearer ${token}`);
      res.status(200).json({
        statusCode: 200,
        message: 'Registration Success',
        token,
        data,
      });
      return;
    } catch (error) {
      return error;
    }
  }

  async emailLogin (body: EmailLoginModel, req: Request, res: Response): Promise<any> {
    try {
      const { email, code, sessionID } = body;
      const redisCode = await this.redisService.get(email + sessionID);
      await checkCaptcha(redisCode, code);
      const dbUser = await this.userDAO.getByEmail(body);
      if (!dbUser) {
        handleResponse({
          res,
          statusCode: 401,
          message: 'Email is not registered, please register.',
        });
        return;
      }
      if (get(dbUser, 'status') === 'inactive') {
        handleResponse({
          res,
          statusCode: 401,
          message: 'Account is inactive, please contact administrator.',
        });
        return;
      }
      const baseData = pick(dbUser, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'avatar',
        'status'
      ]);

      const userId = typeof baseData._id === 'string' ? baseData._id : baseData._id.toString();
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId)
      ]);

      const data = {
        ...baseData,
        permissions: userPermissions,
        routes: routeTree
      };

      const token = await this.generateToken(data);
      res.header('Authorization', `Bearer ${token}`);
      set(req, 'session.user', data);
      res.status(200).json({
        statusCode: 200,
        message: 'Login Success',
        token,
        data
      });
    } catch (error) {
      return error;
    }
  }

  async retrievePassword (body: RetrievePasswordModel, res: Response): Promise<any> {
    try {
      const { email, code, sessionID, password: bodyPassword } = body;
      const redisCode = await this.redisService.get(email + sessionID);
      await checkCaptcha(redisCode, code);
      const password = await decryptPassword(bodyPassword);
      const dbUser = await this.userDAO.getByEmail(body);
      if (!dbUser) {
        handleResponse({
          res,
          statusCode: 401,
          message: 'Email is not registered, please register.',
        });
        return;
      }
      if (get(dbUser, 'status') === 'inactive') {
        handleResponse({
          res,
          statusCode: 401,
          message: 'Account is inactive, please contact administrator.',
        });
        return;
      }
      const result = await this.userDAO.updatePassByEmail({
        email,
        password: await hashPassword(password),
      });
      if (result.matchedCount) {
        handleResponse({
          res,
          statusCode: 200,
          message: 'Password changed successfully',
        });
        await this.sendEmailHttp('/sendEmail', { title: 'nest', message: 'Your password has been changed, please note that it was done in person.', email });
      }
    } catch (error) {
      return error;
    }
  }

  async login (body: LoginModel, req: Request, res: Response): Promise<any> {
    try {
      const { username, email, password: bodyPassword } = body;
      const password = await decryptPassword(bodyPassword);
      let dbUser;
      if (username) {
        dbUser = await this.checkExistingUser('username', username);
        if (!dbUser) return;
      }

      if (email) {
        dbUser = await this.checkExistingUser('email', email);
        if (!dbUser) return;
      }

      if (!dbUser) {
        throw new RegistrationError('User not found');
      }

      const isPassword = await comparePasswords(
        password,
        get(dbUser, 'password'),
      );

      if (!isPassword) {
        throw new RegistrationError('Incorrect password');
      }

      const baseData = pick(dbUser, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'avatar',
        'status'
      ]);

      const userId = typeof baseData._id === 'string' ? baseData._id : baseData._id.toString();
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId)
      ]);

      const data = {
        ...baseData,
        permissions: userPermissions,
        routes: routeTree
      };

      const token = await this.generateToken(data);
      res.header('Authorization', `Bearer ${token}`);
      set(req, 'session.user', data);
      res.status(200).json({
        statusCode: 200,
        message: 'Login Success',
        token,
        data,
      });
    } catch (error) {
      return error;
    }
  }

  async logout (req: Request, res: Response): Promise<any> {
    try {
      const token = await getJWT(req);
      await this.jwtAuthService.invalidateToken(token);
      set(req, 'session.user', null);
      handleResponse({ res, statusCode: 200, message: 'Logout success' });
      return;
    } catch (error) {
      return error;
    }
  }

  async checkExistingUser (field: string, value: string): Promise<any> {
    const dbUser = await this.userDAO.getByAggregate({
      [field]: value,
    });
    if (isEmpty(dbUser)) {
      throw new RegistrationError(`${field === 'username'
        ? 'Account is not registered, please register.'
        : 'Email is not registered, please register.'
        }`);
    }
    if (get(dbUser, '0.role') === 'closed') {
      throw new RegistrationError('The account has been banned',);
    }
    if (get(dbUser, '0.status') === 'inactive') {
      throw new RegistrationError('Account is inactive, please contact administrator',);
    }
    return get(dbUser, '0');
  }

  async generateToken (param: UserModel): Promise<string> {
    const userInfo = await getJwtUserInfo(param);
    const token = await this.jwtAuthService.signPayload(userInfo);
    return token;
  }

  private async assignDefaultRole(userId: string): Promise<void> {
    try {
      const defaultRoleId = 'role_003';
      await this.userRoleDAO.assignRolesToUser(
        userId, 
        [defaultRoleId],
        undefined,
        undefined
      );
      this.logger.log(`成功为用户 ${userId} 分配默认角色: ${defaultRoleId}`);
    } catch (error) {
      this.logger.error(`为用户 ${userId} 分配默认角色失败:`, error.message);
    }
  }

  private async getUserPermissions(userId: string): Promise<string[]> {
    try {
      const userPermissions = await this.userRoleDAO.getUserPermissions(userId);
      
      // 只返回API权限，不混合路由权限
      const apiPermissions = userPermissions.apiPermissions || [];
      
      this.logger.debug(`用户 ${userId} API权限: [${apiPermissions.join(', ')}]`);
      
      return apiPermissions;
    } catch (error) {
      this.logger.error(`获取用户 ${userId} 权限失败:`, error.message, error.stack);
      return [];
    }
  }

  private async getUserRouteTree(userId: string): Promise<any[]> {
    try {
      this.logger.debug(`开始为用户 ${userId} 获取路由树`);
      
      // 1. 获取用户所拥有的所有角色
      const userRoles = await this.userRoleDAO.getUserRoles(userId);
      
      if (userRoles.length === 0) {
        this.logger.warn(`用户 ${userId} 没有任何角色，返回空路由树`);
        return [];
      }
      
      // 2. 检查是否为管理员角色
      const isAdmin = userRoles.some(userRole => 
        userRole.roleId && (
          userRole.roleId.roleCode === 'SUPER_ADMIN' || 
          userRole.roleId.roleCode === 'ADMIN'
        )
      );
      
      // 3. 获取系统所有激活的菜单
      const allMenus = await this.menuItemDAO.findAll();
      const activeMenus = allMenus.filter(menu => menu.isActive);
      
      this.logger.debug(`系统激活菜单数量: ${activeMenus.length}`);
      
      // 4. 管理员直接返回全部菜单树
      if (isAdmin) {
        this.logger.debug(`用户 ${userId} 是管理员，返回全部菜单树`);
        
        const routeTree = this.buildRouteTree(activeMenus);
        
        this.logger.debug(`管理员用户 ${userId} 路由树构建完成，根节点数量: ${routeTree.length}`);
        this.logger.debug(`管理员菜单树包含所有 ${activeMenus.length} 个激活菜单`);
        
        return routeTree;
      }
      
      // 5. 普通用户：收集角色的路由权限
      const allRoutePermissions = new Set<string>();
      const roleNames: string[] = [];
      
      userRoles.forEach(userRole => {
        if (userRole.roleId && userRole.roleId.routePermissions) {
          roleNames.push(userRole.roleId.roleName);
          userRole.roleId.routePermissions.forEach((permission: string) => {
            allRoutePermissions.add(permission);
          });
        }
      });
      
      const routePermissions = Array.from(allRoutePermissions);
      
      this.logger.debug(`用户 ${userId} 拥有角色: [${roleNames.join(', ')}]`);
      this.logger.debug(`用户 ${userId} 路由权限列表: [${routePermissions.join(', ')}]`);
      
      if (routePermissions.length === 0) {
        this.logger.warn(`用户 ${userId} 的角色没有任何路由权限，返回空路由树`);
        return [];
      }
      
      this.logger.debug(`系统菜单路径列表: [${activeMenus.map(m => m.path).join(', ')}]`);
      
      // 6. 根据路由权限筛选菜单
      const allowedMenus = this.filterMenusByPermissions(activeMenus, routePermissions, userId);
      
      this.logger.debug(`用户 ${userId} 有权限的菜单数量: ${allowedMenus.length}`);
      
      // 7. 构建路由树
      const routeTree = this.buildRouteTree(allowedMenus);
      
      this.logger.debug(`用户 ${userId} 路由树构建完成，根节点数量: ${routeTree.length}`);
      
      // 详细显示路由树结构
      this.logger.debug(`用户路由树详细结构:`);
      routeTree.forEach((root, index) => {
        this.logger.debug(`  根菜单 ${index + 1}: ${root.title} (${root.path})`);
        this.logger.debug(`    - children 数量: ${root.children ? root.children.length : 'undefined'}`);
        if (root.children && root.children.length > 0) {
          root.children.forEach((child, childIndex) => {
            this.logger.debug(`      子菜单 ${childIndex + 1}: ${child.title} (${child.path})`);
          });
        } else {
          this.logger.debug(`      没有子菜单`);
        }
      });
      
      return routeTree;
    } catch (error) {
      this.logger.error(`获取用户 ${userId} 路由树失败:`, error.message, error.stack);
      return [];
    }
  }

  /**
   * 根据路由权限筛选菜单，并自动包含必要的父菜单
   * @param menus 所有菜单列表
   * @param routePermissions 路由权限列表
   * @param userId 用户ID（用于日志）
   * @returns 筛选后的菜单列表
   */
  private filterMenusByPermissions(menus: any[], routePermissions: string[], userId: string): any[] {
    // 1. 精确匹配有权限的菜单
    const directlyAllowedMenus = menus.filter(menu => {
      const exactMatch = routePermissions.includes(menu.path);
      
      if (exactMatch) {
        this.logger.debug(`菜单 ${menu.title} (${menu.path}): 精确匹配权限`);
      } else {
        this.logger.debug(`菜单 ${menu.title} (${menu.path}): 无对应权限，跳过`);
      }
      
      return exactMatch;
    });
    
    this.logger.debug(`用户 ${userId} 基于角色权限精确匹配的菜单数量: ${directlyAllowedMenus.length}`);
    
    // 2. 自动包含必要的父菜单（即使没有直接权限，但子菜单有权限时需要显示父菜单）
    const allowedMenuIds = new Set(directlyAllowedMenus.map(menu => menu.id));
    const menuMap = new Map(menus.map(menu => [menu.id, menu]));
    
    // 遍历所有有权限的菜单，确保其父级菜单路径也被包含
    directlyAllowedMenus.forEach(menu => {
      let currentParentId = menu.parentId;
      while (currentParentId) {
        if (!allowedMenuIds.has(currentParentId)) {
          const parentMenu = menuMap.get(currentParentId);
          if (parentMenu) {
            allowedMenuIds.add(currentParentId);
            this.logger.debug(`自动包含父菜单: ${parentMenu.title} (${parentMenu.path}) - 因为子菜单 ${menu.title} 有权限`);
          }
        }
        const parentMenu = menuMap.get(currentParentId);
        currentParentId = parentMenu?.parentId;
      }
    });
    
    // 3. 构建最终的菜单列表
    const finalAllowedMenus = Array.from(allowedMenuIds)
      .map(id => menuMap.get(id))
      .filter(Boolean);
    
    this.logger.debug(`用户 ${userId} 最终菜单数量（包含必要的父菜单）: ${finalAllowedMenus.length}`);
    
    return finalAllowedMenus;
  }

  private buildRouteTree(menuItems: any[]): any[] {
    const menuMap = new Map();
    const rootMenus = [];

    // 过滤掉层级和排序为空、null 或 0 的菜单项
    const filteredMenuItems = menuItems.filter(item => {
      const hasValidLevel = item.level !== null && item.level !== undefined && item.level !== 0;
      const hasValidOrder = item.order !== null && item.order !== undefined && item.order !== 0;
      return hasValidLevel && hasValidOrder;
    });

    // 添加调试信息
    this.logger.debug(`开始构建路由树，总菜单数量: ${menuItems.length}, 过滤后数量: ${filteredMenuItems.length}`);
    this.logger.debug(`菜单列表: ${JSON.stringify(filteredMenuItems.map(m => ({ id: m.id, title: m.title, path: m.path, parentId: m.parentId, level: m.level, order: m.order })))}`);

    // 第一步：创建菜单映射
    filteredMenuItems.forEach(item => {
      menuMap.set(item.id, {
        id: item.id,
        title: item.title,
        path: item.path,
        icon: item.icon,
        parentId: item.parentId,
        level: item.level,
        order: item.order,
        children: [],
      });
    });

    this.logger.debug(`菜单映射创建完成，映射大小: ${menuMap.size}`);

    // 第二步：构建父子关系
    filteredMenuItems.forEach(item => {
      const menuItem = menuMap.get(item.id);
      if (!item.parentId) {
        rootMenus.push(menuItem);
        this.logger.debug(`添加根菜单: ${item.title} (${item.path})`);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          parent.children.push(menuItem);
          this.logger.debug(`添加子菜单: ${item.title} (${item.path}) 到父菜单: ${parent.title} (${parent.path})`);
        } else {
          this.logger.warn(`警告: 菜单 ${item.title} (${item.path}) 的父级 ${item.parentId} 不存在`);
        }
      }
    });

    this.logger.debug(`父子关系构建完成，根节点数量: ${rootMenus.length}`);

    // 第三步：排序
    const sortMenus = (menus: any[]) => {
      menus.sort((a, b) => a.order - b.order);
      menus.forEach(menu => {
        if (menu.children && menu.children.length > 0) {
          sortMenus(menu.children);
        }
      });
    };

    sortMenus(rootMenus);

    // 添加最终结果的调试信息
    this.logger.debug(`路由树构建完成，根节点数量: ${rootMenus.length}`);
    rootMenus.forEach(root => {
      this.logger.debug(`根菜单: ${root.title} (${root.path}), 子菜单数量: ${root.children.length}`);
      root.children.forEach(child => {
        this.logger.debug(`  - 子菜单: ${child.title} (${child.path})`);
      });
    });
    
    return rootMenus;
  }
}
