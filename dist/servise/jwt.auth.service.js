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
exports.JwtAuthService = void 0;
const uuid = require("uuid");
const lodash_1 = require("lodash");
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const configuration_1 = require("../configuration");
const redis_service_1 = require("./redis.service");
let JwtAuthService = class JwtAuthService {
    constructor(redisService) {
        this.redisService = redisService;
        this.redisPrefix = configuration_1.configuration.redisPrefix;
        this.jwtService = new jwt_1.JwtService({
            secret: configuration_1.configuration.jwtKey,
            signOptions: { expiresIn: configuration_1.configuration.tokenTimeout },
        });
    }
    async signPayload(payload) {
        const token = uuid.v4();
        const expiresIn = configuration_1.configuration.tokenTimeout;
        const key = this.redisPrefix + token;
        await this.redisService.setKeyWithExpiration(key, '1', configuration_1.configuration.redisTimeout);
        return this.jwtService.sign(payload, { expiresIn, jwtid: token });
    }
    async updatePayload(key, jwtid, payload) {
        const expiresIn = configuration_1.configuration.tokenTimeout;
        await this.redisService.setKeyWithExpiration(key, '1', configuration_1.configuration.redisTimeout);
        return await this.jwtService.sign(payload, { expiresIn, jwtid });
    }
    async invalidateToken(token) {
        if (!token) {
            return 0;
        }
        const jti = (0, lodash_1.get)(this.jwtService.decode(token, { complete: true }), 'payload.jti');
        const key = this.redisPrefix + jti;
        let result = 0;
        if (await this.redisService.get(key)) {
            result = await this.redisService.del(key);
        }
        return result;
    }
};
JwtAuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [redis_service_1.RedisService])
], JwtAuthService);
exports.JwtAuthService = JwtAuthService;
//# sourceMappingURL=jwt.auth.service.js.map