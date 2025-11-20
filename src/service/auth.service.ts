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
import { MessageService } from '@/service/message.service';
import { UserModel as DomainUserModel } from '@/domain/user';
import { MenuItemModel } from '@/domain/menu';
import { RouteTreeNode } from '@/domain/role/role-response.types';
import { AuthSuccessResponse, MessageResponse } from '@/domain/auth/auth-response.types';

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
    private readonly configService: ApolloConfigService,
    private readonly messageService: MessageService
  ) {
    super({
      getApolloConfig: async () => Promise.resolve({
        emailServicePath: configService.getApolloConfig().emailServicePath,
        emailAuthToken: configService.getApolloConfig().emailAuthToken,
      }),
    });
  }

  async fixRoleConfiguration(): Promise<void> {
    try {
      for (const defaultRole of DEFAULT_ROLES) {
        const existingRole = await this.roleDAO.findByRoleCode(defaultRole.roleCode);
        
        if (existingRole) {
          await this.roleDAO.updateById(existingRole.id, {
            apiPermissions: defaultRole.apiPermissions,
            routePermissions: defaultRole.routePermissions,
            updateTime: new Date()
          });
        } else {
          await this.roleDAO.create({
            ...defaultRole,
            createdTime: new Date(),
            updateTime: new Date()
          });
        }
      }

    } catch (error) {
      this.logger.error('修复角色配置失败:', error.message);
      throw error;
    }
  }
  
  async sendEmail (body: EmailModel): Promise<string> {
    try {
      const { email } = body;
      const key = uuid.v4();
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      await this.sendEmailHttp('/sendEmail', { title: 'Verification Code', message: `Your verification code is: ${code}`, email });
      const config = await this.configService.getApolloConfig();
      await this.redisService.setKeyWithExpiration(email + key, code, Number(config.codeTimeout));
      return key;
    } catch (error) {
      throw new RegistrationError(error.message);
    }
  }

  async createUser (body: RegisterModel): Promise<DomainUserModel> {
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
        await this.assignDefaultRole(String(result._id));
      }
      
      return result;
  }

  async register(body: RegisterModel, res: Response): Promise<AuthSuccessResponse> {
    try {
      const { email } = body;
      const dbData = await this.createUser(body);

      if (!dbData._id) {
        throw new RegistrationError('User creation failed: missing user ID');
      }

      const userId = String(dbData._id);
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId),
      ]);

      const userInfo = {
        ...dbData,
        email,
        permissions: userPermissions,
        routes: routeTree,
      } as unknown as UserModel;

      const token = await this.generateToken(userInfo);
      res.header('Authorization', `Bearer ${token}`);

      return {
        token,
        userInfo,
      };
    } catch (error) {
      this.logger.error(`注册失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw this.normalizeAuthError(error, 'Registration failed');
    }
  }

  async emailLogin(body: EmailLoginModel, req: Request, res: Response): Promise<AuthSuccessResponse> {
    try {
      const { email, code, sessionID } = body;
      const redisCode = await this.redisService.get(email + sessionID);
      await checkCaptcha(redisCode, code);
      const dbUser = await this.userDAO.getByEmail(body);
      if (!dbUser) {
        throw new RegistrationError('Email is not registered, please register.');
      }
      if (get(dbUser, 'status') === 'inactive') {
        throw new RegistrationError('Account is inactive, please contact administrator.');
      }

      const dbData = pick(dbUser, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'avatar',
        'status',
      ]);

      if (!dbData._id) {
        throw new RegistrationError('User data is invalid.');
      }

      const userId = String(dbData._id);
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId),
      ]);

      const userInfo = {
        ...dbData,
        permissions: userPermissions,
        routes: routeTree,
      } as unknown as UserModel;

      const token = await this.generateToken(userInfo);
      res.header('Authorization', `Bearer ${token}`);
      set(req, 'session.user', userInfo);

      return {
        token,
        userInfo,
      };
    } catch (error) {
      this.logger.error(`邮箱验证码登录失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw this.normalizeAuthError(error, 'Login failed');
    }
  }

  async retrievePassword(body: RetrievePasswordModel): Promise<MessageResponse> {
    try {
      const { email, code, sessionID, password: bodyPassword } = body;
      const redisCode = await this.redisService.get(email + sessionID);
      await checkCaptcha(redisCode, code);
      const password = await decryptPassword(bodyPassword);
      const dbUser = await this.userDAO.getByEmail(body);

      if (!dbUser) {
        throw new RegistrationError('Email is not registered, please register.');
      }
      if (get(dbUser, 'status') === 'inactive') {
        throw new RegistrationError('Account is inactive, please contact administrator.');
      }

      const result = await this.userDAO.updatePassByEmail({
        email,
        password: await hashPassword(password),
      });

      if (!result.matchedCount) {
        throw new RegistrationError('Password change failed');
      }

      await this.sendEmailHttp('/sendEmail', {
        title: 'nest',
        message: 'Your password has been changed, please note that it was done in person.',
        email,
      });

      try {
        if (dbUser._id) {
          await this.messageService.sendPasswordChangedMessage(String(dbUser._id));
        }
      } catch (msgError) {
        this.logger.error('发送密码修改消息失败', msgError instanceof Error ? msgError.stack : msgError);
      }

      return { message: 'Password has been reset successfully.' };
    } catch (error) {
      this.logger.error(`找回密码失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw this.normalizeAuthError(error, 'Password retrieval failed');
    }
  }

  async login(body: LoginModel, req: Request, res: Response): Promise<AuthSuccessResponse> {
    try {
      const { username, email, password: bodyPassword } = body;
      const password = await decryptPassword(bodyPassword);
      let dbUser;

      if (username) {
        dbUser = await this.checkExistingUser('username', username);
      }

      if (!dbUser && email) {
        dbUser = await this.checkExistingUser('email', email);
      }

      if (!dbUser) {
        throw new RegistrationError('User not found');
      }

      const isPassword = await comparePasswords(password, get(dbUser, 'password'));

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
        'status',
      ]);

      if (!baseData._id) {
        throw new RegistrationError('User data is invalid');
      }

      const userId = String(baseData._id);
      const [userPermissions, routeTree] = await Promise.all([
        this.getUserPermissions(userId),
        this.getUserRouteTree(userId),
      ]);

      const userInfo = {
        ...baseData,
        permissions: userPermissions,
        routes: routeTree,
      } as unknown as UserModel;

      const token = await this.generateToken(userInfo);
      res.header('Authorization', `Bearer ${token}`);
      set(req, 'session.user', userInfo);

      return {
        token,
        userInfo,
      };
    } catch (error) {
      this.logger.error(`账号/邮箱登录失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw this.normalizeAuthError(error, 'Login failed');
    }
  }

  async logout(req: Request): Promise<void> {
    try {
      const token = await getJWT(req);
      await this.jwtAuthService.invalidateToken(token);
      set(req, 'session.user', null);
    } catch (error) {
      this.logger.error(`退出登录失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw this.normalizeAuthError(error, 'Logout failed');
    }
  }

  async checkExistingUser (field: string, value: string): Promise<DomainUserModel> {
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

  private normalizeAuthError(error: unknown, fallbackMessage: string): RegistrationError {
    if (error instanceof RegistrationError) {
      return error;
    }
    if (error instanceof Error) {
      return new RegistrationError(error.message || fallbackMessage);
    }
    return new RegistrationError(fallbackMessage);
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
    } catch (error) {
      this.logger.error(`为用户 ${userId} 分配默认角色失败:`, error.message);
    }
  }

  private async getUserPermissions(userId: string): Promise<string[]> {
    try {
      const userPermissions = await this.userRoleDAO.getUserPermissions(userId);
      const apiPermissions = userPermissions.apiPermissions || [];
      return apiPermissions;
    } catch (error) {
      this.logger.error(`获取用户 ${userId} 权限失败:`, error.message, error.stack);
      return [];
    }
  }

  private async getUserRouteTree(userId: string): Promise<RouteTreeNode[]> {
    try {
      const userRoles = await this.userRoleDAO.getUserRoles(userId);
      if (userRoles.length === 0) {
        this.logger.warn(`用户 ${userId} 没有任何角色，返回空路由树`);
        return [];
      }
      const isAdmin = userRoles.some(userRole => 
        userRole.roleId && typeof userRole.roleId !== 'string' && (
          userRole.roleId.roleCode === 'SUPER_ADMIN' || 
          userRole.roleId.roleCode === 'ADMIN'
        )
      );
      const allMenus = await this.menuItemDAO.findAll();
      const activeMenus = allMenus.filter(menu => menu.isActive);
      if (isAdmin) {
        const routeTree = this.buildRouteTree(activeMenus);
        return routeTree;
      }
      const allRoutePermissions = new Set<string>();
      const roleNames: string[] = [];
      userRoles.forEach(userRole => {
        if (userRole.roleId && typeof userRole.roleId !== 'string' && userRole.roleId.routePermissions) {
          roleNames.push(userRole.roleId.roleName);
          userRole.roleId.routePermissions.forEach((permission: string) => {
            allRoutePermissions.add(permission);
          });
        }
      });
      
      const routePermissions = Array.from(allRoutePermissions);
      if (routePermissions.length === 0) {
        this.logger.warn(`用户 ${userId} 的角色没有任何路由权限，返回空路由树`);
        return [];
      }
      const allowedMenus = this.filterMenusByPermissions(activeMenus, routePermissions, userId);
      const routeTree = this.buildRouteTree(allowedMenus);
      return routeTree;
    } catch (error) {
      this.logger.error(`获取用户 ${userId} 路由树失败:`, error.message, error.stack);
      return [];
    }
  }

  private filterMenusByPermissions(menus: MenuItemModel[], routePermissions: string[], userId: string): MenuItemModel[] {
    const directlyAllowedMenus = menus.filter(menu => {
      const exactMatch = routePermissions.includes(menu.path);
      return exactMatch;
    });
    const allowedMenuIds = new Set(directlyAllowedMenus.map(menu => menu.id));
    const menuMap = new Map(menus.map(menu => [menu.id, menu]));
    directlyAllowedMenus.forEach(menu => {
      let currentParentId = menu.parentId;
      while (currentParentId) {
        if (!allowedMenuIds.has(currentParentId)) {
          const parentMenu = menuMap.get(currentParentId);
          if (parentMenu) {
            allowedMenuIds.add(currentParentId);
          }
        }
        const parentMenu = menuMap.get(currentParentId);
        currentParentId = parentMenu?.parentId;
      }
    });
    const finalAllowedMenus = Array.from(allowedMenuIds)
      .map(id => menuMap.get(id))
      .filter(Boolean);
    return finalAllowedMenus;
  }

  private buildRouteTree(menuItems: MenuItemModel[]): RouteTreeNode[] {
    const menuMap = new Map<string, RouteTreeNode>();
    const rootMenus: RouteTreeNode[] = [];
    const filteredMenuItems = menuItems.filter(item => {
      const hasValidLevel = item.level !== null && item.level !== undefined && item.level !== 0;
      const hasValidOrder = item.order !== null && item.order !== undefined && item.order !== 0;
      return hasValidLevel && hasValidOrder;
    });
    filteredMenuItems.forEach(item => {
      menuMap.set(item.id, {
        id: item.id,
        title: item.title,
        path: item.path,
        componentPath: item.componentPath,
        icon: item.icon,
        parentId: item.parentId,
        level: item.level,
        order: item.order,
        children: [],
      });
    });
    filteredMenuItems.forEach(item => {
      const menuItem = menuMap.get(item.id);
      if (!item.parentId) {
        rootMenus.push(menuItem);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          parent.children.push(menuItem);
        } else {
          this.logger.warn(`警告: 菜单 ${item.title} (${item.path}) 的父级 ${item.parentId} 不存在`);
        }
      }
    });
    const sortMenus = (menus: RouteTreeNode[]) => {
      menus.sort((a, b) => (a.order || 0) - (b.order || 0));
      menus.forEach(menu => {
        if (menu.children && menu.children.length > 0) {
          sortMenus(menu.children);
        }
      });
    };

    sortMenus(rootMenus);
    return rootMenus;
  }
}
