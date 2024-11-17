import { get, pick, isEmpty } from 'lodash';
import * as uuid from 'uuid';
import { Injectable } from '@nestjs/common';

import { JwtAuthService } from './jwt.auth.service';
import { RedisService } from './redis.service';
import { ApolloConfigService } from '@/servise/apollo.service';
import { RegistrationError } from '@/error/common.error';
import { EmailManager } from '@/manager/email-manager';
import { UserDAO } from '@/db/service/user-dao';
import { getJWT } from '@/utils/common';
import { LoginModel } from '@/joi-validation/model/login';
import { EmailModel } from '@/joi-validation/model/send-email';
import { RegisterModel } from '@/joi-validation/model/register';
import { EmailLoginModel } from '@/joi-validation/model/email-login';
import { UserModel } from '@/joi-validation/model';
import { RetrievePasswordModel } from '@/joi-validation/model/retrieve-password';

import {
  comparePasswords,
  checkCaptcha,
  decryptPassword,
  hashPassword,
  handleResponse,
  generateUniqueAccount,
  getJwtUserInfo,
} from '@/utils/common';

@Injectable()
export class AuthService extends EmailManager {
  private authConfig;

  constructor(
    private readonly jwtAuthService: JwtAuthService,
    private readonly redisService: RedisService,
    private readonly userDAO: UserDAO,
    private readonly configService: ApolloConfigService
  ) {
    super(configService);
  }

  async onModuleInit() {
    this.authConfig = await this.configService.getApolloConfig();
  }


  async sendEmail (body: EmailModel): Promise<any> {
    try {
      const { email } = body;
      const key = uuid.v4();
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      console.log(code);
      await this.sendEmailHttp('/sendEmail', { title: 'Verification Code', message: `Your verification code is: ${code}`, email });
      await this.redisService.setKeyWithExpiration(email + key, code, Number(this.authConfig.codeTimeout));
      return key;
    } catch (error) {
      throw new RegistrationError(error.message);
    }
  }

  async registerByEmail (body: RegisterModel): Promise<any> {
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
    return result;
  }

  async register (body: RegisterModel, res: any): Promise<any> {
    try {
      const { email } = body;
      const data = await this.registerByEmail(body);
      const token = await this.generateToken({ ...data, email });
      res.header('Authorization', `Bearer ${token}`);
      res.status(200).json({
        statusCode: 200,
        message: 'Registration Success',
        token,
        data,
      });
      return;
    } catch (error) {
      if (error instanceof RegistrationError) {
        handleResponse({ res, statusCode: 401, message: error.message });
        return;
      }
      throw new Error(error.message);
    }
  }

  async emailLogin (body: EmailLoginModel, req: any, res: any): Promise<any> {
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
      const data = pick(dbUser, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'uiSecItemList',
        'avatar'
      ]);
      const token = await this.generateToken(data);
      res.header('Authorization', `Bearer ${token}`);
      req.session.user = data;
      res.status(200).json({
        statusCode: 200,
        message: 'Login Success',
        token,
        data
      });
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async retrievePassword (body: RetrievePasswordModel, res: any): Promise<any> {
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
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async login (body: LoginModel, req: any, res: any): Promise<any> {
    try {
      const { username, email, password: bodyPassword } = body;
      const password = await decryptPassword(bodyPassword);
      let dbUser;
      if (username) {
        dbUser = await this.checkExistingUser(res, 'username', username);
        if (!dbUser) return;
      }

      if (email) {
        dbUser = await this.checkExistingUser(res, 'email', email);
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

      const data = pick(dbUser, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'uiSecItemList',
        'avatar'
      ]);
      const token = await this.generateToken(data);
      res.header('Authorization', `Bearer ${token}`);
      req.session.user = data;
      res.status(200).json({
        statusCode: 200,
        message: 'Login Success',
        token,
        data,
      });
    } catch (error) {
      if (error instanceof RegistrationError) {
        handleResponse({ res, statusCode: 401, message: error.message });
        return;
      }
      throw new Error(error.message);
    }
  }

  async logout (req: any, res: any): Promise<any> {
    try {
      const token = await getJWT(req);
      await this.jwtAuthService.invalidateToken(token);
      req.session.user = null;
      handleResponse({ res, statusCode: 200, message: 'Logout success' });
      return;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async checkExistingUser (res: any, field: any, value: any): Promise<any> {
    const dbUser = await this.userDAO.getByAggregate({
      [field]: value,
    });
    if (isEmpty(dbUser)) {
      handleResponse({
        res,
        statusCode: 401,
        message: `${field === 'username'
            ? 'Account is not registered, please register.'
            : 'Email is not registered, please register.'
          }`,
      });
      return;
    }
    if (get(dbUser, '0.role') === 'closed') {
      handleResponse({
        res,
        statusCode: 401,
        message: 'The account has been banned',
      });
      return;
    }
    return get(dbUser, '0');
  }

  async generateToken (param: UserModel): Promise<string> {
    const userInfo = await getJwtUserInfo(param);
    const token = await this.jwtAuthService.signPayload(userInfo);
    return token;
  }
}
