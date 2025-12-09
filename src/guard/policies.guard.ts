import { get, set} from 'lodash';
import { CaslAbilityFactory } from '@/casl/ability.factory';
import {
  CanActivate,
  ExecutionContext,
  SetMetadata,
  Injectable,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AppAbility } from '@/casl/ability.factory';

import { getJWT } from '@/utils/common';
import { RoleCode } from '@/domain/permissions';

interface IPolicyHandler {
  handle(ability: AppAbility): boolean;
}

export const CHECK_POLICIES_KEY = 'check_policy';
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
  SetMetadata(CHECK_POLICIES_KEY, handlers);

type PolicyHandlerCallback = (ability: AppAbility) => boolean;

export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
@Injectable()
export class PoliciesGuard implements CanActivate {
  private readonly jwtService = new JwtService();

  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policyHandlers =
      this.reflector.get<PolicyHandler[]>(
        CHECK_POLICIES_KEY,
        context.getHandler(),
      ) || [];

    const request = context.switchToHttp().getRequest<Request & { requestId?: string }>();
    const token = await getJWT(request);
    const payload = get(this.jwtService.decode(token, { complete: true }), 'payload');

    const roles = get(payload, 'role', []);
    if (Array.isArray(roles) && roles.includes(RoleCode.SUPER_ADMIN)) {
      return true;
    }

    const ability = this.caslAbilityFactory.createForUser(payload);
    set(request, 'user', payload);
    return policyHandlers.every((handler) =>
      this.execPolicyHandler(handler, ability),
    );
  }

  private execPolicyHandler(handler: PolicyHandler, ability: AppAbility) {
    if (typeof handler === 'function') {
      return handler(ability);
    }
    return handler.handle(ability);
  }
}
