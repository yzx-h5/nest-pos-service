import { Observable } from 'rxjs';
import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
export declare class JwtAuthGuard implements CanActivate {
    private readonly reflector;
    private readonly redisService;
    private readonly jwtAuthService;
    private readonly jwtService;
    constructor(reflector: Reflector);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
export declare class SessionAuthGuard implements CanActivate {
    private readonly redisService;
    private readonly jwtAuthService;
    private readonly jwtService;
    constructor();
    canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean>;
}
