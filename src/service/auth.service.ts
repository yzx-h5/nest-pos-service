import { Request, Response } from 'express';
import { get, isEmpty, pick, set } from 'lodash';
import * as uuid from 'uuid';
import { Injectable } from '@nestjs/common';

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
import { LoginModel } from '@/joi-validation/model/login';
import { EmailModel } from '@/joi-validation/model/send-email';
import { RegisterModel } from '@/joi-validation/model/register';
import { EmailLoginModel } from '@/joi-validation/model/email-login';
import { UserModel } from '@/joi-validation/model';
import { RetrievePasswordModel } from '@/joi-validation/model/retrieve-password';

@Injectable()
export class AuthService extends EmailManager {
  constructor(
    private readonly jwtAuthService: JwtAuthService,
    private readonly redisService: RedisService,
    private readonly userDAO: UserDAO,
    private readonly userRoleDAO: UserRoleDAO,
    private readonly menuItemDAO: MenuItemDAO,
    private readonly configService: ApolloConfigService
  ) {
    super(configService);
  }
  
  async sendEmail (body: EmailModel): Promise<any> {
    try {
      const { email } = body;
      const key = uuid.v4();
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      console.log(code);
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
      
      // 自动为新用户分配默认角色
      if (result && result._id) {
        await this.assignDefaultRole(result._id.toString());
      }
      
      return result;
  }

  async register (body: RegisterModel, res: Response): Promise<any> {
    try {
      const { email } = body;
      const userData = await this.createUser(body);
      
      // 获取用户权限和路由树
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

      // 获取用户权限和路由树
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
      //检查是否注册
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
      //修改密码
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

      // 获取用户权限和路由树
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

  // 为新注册用户分配默认角色
  private async assignDefaultRole(userId: string): Promise<void> {
    try {
      // 分配默认的普通用户角色（role_003 - USER）
      const defaultRoleId = 'role_003';
      await this.userRoleDAO.assignRolesToUser(
        userId, 
        [defaultRoleId],
        undefined, // 系统自动分配，无分配者
        undefined  // 无过期时间
      );
      console.log(`✅ 成功为用户 ${userId} 分配默认角色: ${defaultRoleId}`);
    } catch (error) {
      // 角色分配失败不应该影响用户注册，记录错误即可
      console.error(`❌ 为用户 ${userId} 分配默认角色失败:`, error.message);
    }
  }

  // 获取用户权限（从角色中获取）
  private async getUserPermissions(userId: string): Promise<string[]> {
    try {
      // 获取用户的所有角色权限
      const userPermissions = await this.userRoleDAO.getUserPermissions(userId);
      // 合并API权限和路由权限
      const rolePermissions = [
        ...(userPermissions.apiPermissions || []),
        ...(userPermissions.routePermissions || [])
      ];

      // 去重处理
      const finalPermissions = [...new Set(rolePermissions)];
      
      return finalPermissions;
    } catch (error) {
      console.error(`❌ 获取用户 ${userId} 权限失败:`, error.message, error.stack);
      // 出错时返回空权限列表
      return [];
    }
  }

  // 获取用户路由树（根据角色权限过滤）
  private async getUserRouteTree(userId: string): Promise<any[]> {
    try {
      console.log(`🌲 开始为用户 ${userId} 获取路由树`);
      
      // 获取用户的路由权限
      const userPermissions = await this.userRoleDAO.getUserPermissions(userId);
      const routePermissions = userPermissions.routePermissions || [];
      
      console.log(`🚪 用户路由权限:`, routePermissions);
      
      if (routePermissions.length === 0) {
        console.log(`⚠️ 用户 ${userId} 没有路由权限，返回空路由树`);
        return [];
      }
      
      // 获取所有激活的菜单项
      const allMenus = await this.menuItemDAO.findAll();
      console.log(`📋 系统所有菜单数量: ${allMenus.length}`);
      
      // 根据路由权限过滤菜单项（支持父级权限包含子级）
      const allowedMenus = allMenus.filter(menu => {
        // 检查精确匹配
        const exactMatch = routePermissions.includes(menu.path);
        
        // 检查父级权限匹配（如果有 /dashboard 权限，则 /dashboard/xxx 也有权限）
        const parentMatch = routePermissions.some(permission => {
          return menu.path.startsWith(permission + '/') || menu.path === permission;
        });
        
        const hasPermission = exactMatch || parentMatch;
        console.log(`🔍 检查菜单 ${menu.title} (${menu.path}): ${hasPermission ? '✅' : '❌'} ${exactMatch ? '[精确]' : parentMatch ? '[父级]' : ''}`);
        return hasPermission && menu.isActive;
      });
      
      console.log(`✅ 用户有权限的菜单数量: ${allowedMenus.length}`);
      
      // 构建路由树
      const routeTree = this.buildRouteTree(allowedMenus);
      
      console.log(`🌲 用户 ${userId} 路由树构建完成，根节点数量: ${routeTree.length}`);
      
      return routeTree;
    } catch (error) {
      console.error(`❌ 获取用户 ${userId} 路由树失败:`, error.message, error.stack);
      return [];
    }
  }

  // 构建路由树结构
  private buildRouteTree(menuItems: any[]): any[] {
    const menuMap = new Map();
    const rootMenus = [];

    // 先创建所有菜单项的映射
    menuItems.forEach(item => {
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

    // 构建树结构
    menuItems.forEach(item => {
      const menuItem = menuMap.get(item.id);
      if (!item.parentId) {
        rootMenus.push(menuItem);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          parent.children.push(menuItem);
        }
      }
    });

    // 递归排序所有层级的菜单
    const sortMenus = (menus: any[]) => {
      menus.sort((a, b) => a.order - b.order);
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
