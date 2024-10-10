"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtAuthModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const configuration_1 = require("../configuration");
const jwt_auth_service_1 = require("../servise/jwt.auth.service");
const redis_service_1 = require("../servise/redis.service");
const jwt_2 = require("@nestjs/jwt");
let JwtAuthModule = class JwtAuthModule {
};
JwtAuthModule = __decorate([
    (0, common_1.Module)({
        imports: [
            jwt_1.JwtModule.register({
                secret: configuration_1.configuration.jwtKey,
                signOptions: { expiresIn: configuration_1.configuration.tokenTimeout },
            }),
        ],
        providers: [jwt_auth_service_1.JwtAuthService, jwt_2.JwtService, redis_service_1.RedisService],
    })
], JwtAuthModule);
exports.JwtAuthModule = JwtAuthModule;
//# sourceMappingURL=jwt.module.js.map