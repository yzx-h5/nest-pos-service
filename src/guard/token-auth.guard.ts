import { get } from 'lodash';
import { 
  CanActivate, 
  ExecutionContext,
  Injectable,
  UnauthorizedException,
 } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { POLICY_KEY } from '@/decorator/policy.decorator';
@Injectable()
export class TokenAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request: Request = context.switchToHttp().getRequest();
    let token = get(request, 'headers.auth-token');
    // 如果请求头中没有token，尝试从请求体获取
    if (!token) {
      token = get(request, 'body.auth-token') || get(request, 'body.authToken') || get(request, 'query.auth-token');
    }
    
    if (!token) {
      throw new UnauthorizedException('auth-token is missing from the request header and body');
    }
    const policy = this.reflector.get<string>(POLICY_KEY, context.getHandler());
    if (!policy) {
      return true;
    }
    return this.checkAuthToken(policy, token);
  }

  checkAuthToken(policy: string, token: string): boolean {
    return policy === token;
  }
}
