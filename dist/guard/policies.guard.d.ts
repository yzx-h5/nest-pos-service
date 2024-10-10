import { CaslAbilityFactory } from '@/casl/ability.factory';
import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppAbility } from '@/casl/ability.factory';
interface IPolicyHandler {
    handle(ability: AppAbility): boolean;
}
export declare const CHECK_POLICIES_KEY = "check_policy";
export declare const CheckPolicies: (...handlers: PolicyHandler[]) => import("@nestjs/common").CustomDecorator<string>;
type PolicyHandlerCallback = (ability: AppAbility) => boolean;
export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
export declare class PoliciesGuard implements CanActivate {
    private reflector;
    private caslAbilityFactory;
    private readonly jwtService;
    constructor(reflector: Reflector, caslAbilityFactory: CaslAbilityFactory);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private execPolicyHandler;
}
export {};
