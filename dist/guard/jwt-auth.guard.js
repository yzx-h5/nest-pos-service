"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionAuthGuard = exports.JwtAuthGuard = void 0;
const jwt = require("jsonwebtoken");
const lodash_1 = require("lodash");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const jwt_1 = require("@nestjs/jwt");
const configuration_1 = require("../configuration");
const redis_service_1 = require("../servise/redis.service");
const jwt_auth_service_1 = require("../servise/jwt.auth.service");
const common_2 = require("../utils/common");
let JwtAuthGuard = class JwtAuthGuard {
    constructor(reflector) {
        this.reflector = reflector;
        this.redisService = new redis_service_1.RedisService();
        this.jwtAuthService = new jwt_auth_service_1.JwtAuthService(new redis_service_1.RedisService());
        this.jwtService = new jwt_1.JwtService();
        this.jwtService = new jwt_1.JwtService({
            secret: configuration_1.configuration.jwtKey,
            signOptions: { expiresIn: configuration_1.configuration.tokenTimeout },
        });
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        try {
            const token = await (0, common_2.getJWT)(request);
            const payload = (0, lodash_1.get)(this.jwtService.decode(token, { complete: true }), 'payload');
            const { jti: jwtid } = payload;
            const userInfo = await (0, common_2.getJwtUserInfo)(payload);
            const key = configuration_1.configuration.redisPrefix + jwtid;
            const isBlacklisted = await this.redisService.get(key);
            if (!isBlacklisted) {
                throw new common_1.UnauthorizedException('Token has been invalidated.');
            }
            request['user'] = jwt.verify(token, configuration_1.configuration.jwtKey);
            const jwtToken = await this.jwtAuthService.updatePayload(key, jwtid, userInfo);
            response.setHeader('Access-Control-Allow-Origin', '*');
            response.setHeader('Access-Control-expose-Headers', 'x-token');
            response.set('x-token', `${jwtToken}`);
            return true;
        }
        catch (error) {
            if (error.name === 'TokenExpiredError') {
                throw new common_1.UnauthorizedException('Token has expired');
            }
            else {
                throw new common_1.ForbiddenException('Token is invalid');
            }
        }
    }
};
JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], JwtAuthGuard);
exports.JwtAuthGuard = JwtAuthGuard;
let SessionAuthGuard = class SessionAuthGuard {
    constructor() {
        this.redisService = new redis_service_1.RedisService();
        this.jwtAuthService = new jwt_auth_service_1.JwtAuthService(new redis_service_1.RedisService());
        this.jwtService = new jwt_1.JwtService();
        this.jwtService = new jwt_1.JwtService({
            secret: configuration_1.configuration.jwtKey,
            signOptions: { expiresIn: configuration_1.configuration.tokenTimeout },
        });
    }
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        return !!(0, lodash_1.get)(request, 'session.user');
    }
};
SessionAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], SessionAuthGuard);
exports.SessionAuthGuard = SessionAuthGuard;
//# sourceMappingURL=jwt-auth.guard.js.map