import { Request } from 'express';
import { UserModel } from '@/domain/user';

/**
 * 认证请求接口，扩展了 Express Request，包含用户信息
 */
export interface AuthenticatedRequest extends Request {
  user: UserModel & { _id: string | { toString(): string } };
}

