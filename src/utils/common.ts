import cryptoJS = require('crypto-js');
import { Types } from 'mongoose';
const sharp = require('sharp');
import { get, isString, pick, pickBy } from 'lodash';
import { genSalt, hash, compare } from 'bcryptjs';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { UnauthorizedException } from '@nestjs/common';
import { catchError, map, timeout } from 'rxjs/operators';

import { ApolloConfigService } from '@/service/apollo.service';
import { RedisService } from '@/service/redis.service';
import { FmtResponse, IFmtResponse } from '@/utils/fmt-response';
import {
  ApiTimeoutError,
  CommonError,
  UnknownError,
  RegistrationError,
  RequestParamsError,
} from '@/error/common.error';
import { UserInfoType } from '@/domain/service/UserInfoType';
import { ResType } from '@/domain/service/ResType';
import { UserModel } from '@/joi-validation/model';

/**
 * 生成唯一账号
 * @returns {string}
 */
export async function generateUniqueAccount(): Promise<string> {
  const year = new Date().getFullYear().toString();
  const randomPart = Math.floor(1000000 + Math.random() * 9000000).toString();
  const seconds = Math.floor(new Date().getTime() / 1000)
    .toString()
    .substr(-2);
  const result = (year + randomPart + seconds).substring(2);
  return result;
}

/**
 * 密码加密
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    // 生成 salt (随机值)
    const result = await genSalt(10);
    // 使用 salt 对密码进行哈希
    return await hash(password, result);
  } catch (error) {
    throw error;
  }
}

/**
 * 密码验证
 * @param {string} inputPassword
 * @param {string} hashedPassword
 * @returns {Promise<boolean>}
 */
export async function comparePasswords(
  inputPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  try {
    const isMatch = await compare(inputPassword, hashedPassword);
    return isMatch;
  } catch (error) {
    throw error;
  }
}

/**
 * 采集jwt用户信息
 * @param {UserModel} param
 * @returns {Promise<UserInfoType>}
 */
export async function getJwtUserInfo(param: UserModel): Promise<UserInfoType> {
  return pick(param, [
    '_id',
    'email',
    'role',
    'username',
    'realName',
    'permissions',
  ]);
}

/**
 * 从请求中获取JWT令牌
 * @param {Request} req
 * @returns {Promise<string>}
 */
export async function getJWT(req: Request): Promise<string> {
  if (!req) return;

  const tokenWithBearer = get(req, 'headers.authorization') || get(req, 'query.token') ||  get(req, 'headers.authorization-swagger');
  if (!tokenWithBearer) {
    throw new UnauthorizedException('No token provided');
  }

  const [, token] = tokenWithBearer.split('Bearer ');
  if (token) {
    return token;
  }
  
  const tokenFromBody = get(req, 'query.token');
  if (tokenFromBody) {
    return tokenFromBody;
  }
}

/**
 * 处理响应
 * @param {ResType} param
 */
export function handleResponse(param: ResType): void {
  const { res, statusCode, message } = param;
  res.status(statusCode).json({ statusCode, message });
  return;
}

/**
 * 处理控制器异常
 * @param {observable} err
 */
export function throwControllerExceptions<T>(
  observable: Observable<T>,
  res?: Response,
  type?: string,
): Observable<IFmtResponse<T>> {
  const apollo = new ApolloConfigService(new RedisService());
  const config = apollo.getApolloConfig();
  
  return observable.pipe(
    timeout(Number(config.apiTimeout)),
    map((data) => {
      if (data instanceof CommonError) {
        throw data;
      }
      if (['inline', 'attachment'].includes(type)) {
        const base64String = get(data, 'data');
        if (!base64String) {
          res.send();
          return;
        }
        const fileBuffer = Buffer.from(base64String, 'base64');
        const fileType = get(data, 'type');
        res.setHeader('Content-Type', fileType);
        const fileName = get(data, 'name');
        res.setHeader('Content-Disposition', `${type}; filename=${fileName}`);
        res.send(fileBuffer);
      }
      return FmtResponse.success(data);
    }),
    catchError((err) => {
      switch (err.name) {
        case 'TimeoutError':
          throw new ApiTimeoutError();
        case 'RequestParamsError':
            throw new RequestParamsError(err?.message);
        case 'RegistrationError':
          throw new RegistrationError(err?.message);
        default:
          throw new UnknownError(err?.message);
      }
    }),
  );
}

/**
 * 如果文件名有中文直接替换为photo
 * @param str
 * @returns
 */
export function generatePhotoFileName(str: string): string {
  const originalName = Buffer.from(str, 'latin1').toString('utf8');
  const regex = /\.[^.]*$/;
  const match = originalName.match(regex);
  const extension = match ? match[0].substring(1) : '';

  const timestamp = new Date().getTime();
  return `${timestamp}.${extension}`;
}
/**
 * 解密加密参数
 * @param str
 * @returns
 */
export async function decryptPassword(encryptedPassword: string): Promise<string> {
  const apollo = new ApolloConfigService(new RedisService());
  const config = await apollo.getApolloConfig();
  const decryptedBytes = cryptoJS.AES.decrypt(
    encryptedPassword,
    config.secretKey,
  );
  const decryptedPassword = decryptedBytes.toString(cryptoJS.enc.Utf8);
  return decryptedPassword;
}

/**
 * 检查验证码
 * @param redisCode
 * @param code
 */
export function checkCaptcha(redisCode: string, code: string | number): void {
  if (!redisCode) {
    throw new RegistrationError('Captcha not valid');
  }
  if (redisCode !== code.toString()) {
    throw new RegistrationError('Captcha not correct');
  }
}

/**
 * 处理图片，包括调整尺寸和压缩
 * @param buffer - 原始图片数据的 Buffer
 * @param width - 目标宽度，保持原始比例
 * @param quality - 压缩质量（仅适用于 JPEG 格式）
 * @param format - 图像格式（例如 'jpeg', 'png', 'webp'）
 * @returns 处理后的图片数据 Buffer
 */
export async function processImage(
  buffer: Buffer,
  fileType: string,
  width: number = 800,
  quality: number = 90,
  format: 'jpeg' | 'png' | 'webp' = 'jpeg'
): Promise<Buffer> {
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(fileType)) {
      return buffer;
    }
    const imageSizeInMB = buffer.length / (1024 * 1024);
    if (imageSizeInMB <= 1) {
      return buffer;
    }

    const image = sharp(buffer);
    image.resize({ width, fit: 'inside', withoutEnlargement: true });

    switch (format) {
      case 'jpeg':
        image.jpeg({ quality });
        break;
      case 'png':
        image.png();
        break;
      case 'webp':
        image.webp({ quality });
        break;
      default:
        throw new Error('Unsupported format');
    }

    return await image.toBuffer();
  } catch (error) {
    throw new Error(`Image processing failed: ${error.message}`);
  }
}

export const buildRegexFilters = (filters: Record<string, unknown> | object): Record<string, unknown> => {
  // 将 object 转换为 Record<string, unknown>
  const filtersRecord = filters as Record<string, unknown>;
  const validFilters = pickBy(filtersRecord, (value) =>
    (isString(value) && value.trim() !== '') || value instanceof Types.ObjectId
  ) as Record<string, string | Types.ObjectId>;

  if (Object.keys(validFilters).length === 0) {
    return {};
  }

  const query: Record<string, unknown> = {};

  if (validFilters._id && Types.ObjectId.isValid(validFilters._id as string)) {
    query['_id'] = new Types.ObjectId(validFilters._id as string);
  }
  
  if (validFilters.uid && Types.ObjectId.isValid(validFilters.uid as string)) {
    query['uid'] = new Types.ObjectId(validFilters.uid as string);
  }

  const orFilters: Array<Record<string, { $regex: string; $options: string }>> = [];

  Object.keys(validFilters).forEach((key) => {
    if (key !== '_id' && key !== 'uid' && isString(validFilters[key])) {
      orFilters.push({
        [key]: {
          $regex: validFilters[key] as string,
          $options: 'i',
        },
      });
    }
  });

  if (orFilters.length > 0) {
    query['$or'] = orFilters;
  }

  return query;
};