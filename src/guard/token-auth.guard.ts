import { get } from 'lodash';
import { 
  CanActivate, 
  ExecutionContext,
  Injectable,
  UnauthorizedException,
 } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { configuration } from '@/configuration';
import { POLICY_KEY } from '@/decorator/policy.decorator';


@Injectable()
export class TokenAuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();
    const token = get(request, 'headers.auth-token');
    if (!token) {
      throw new UnauthorizedException('auth-token is missing from the request header');
    }
    const policy = this.reflector.get<string>(POLICY_KEY, context.getHandler());
    if (!policy) {
      return true;
    }
    return this.checkAuthToken(policy, token);
  }

  checkAuthToken(policy: string, token: string): boolean {
    return get(configuration, policy) === token;
  }
}
