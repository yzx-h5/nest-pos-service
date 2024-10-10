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
exports.TokenAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const configuration_1 = require("../configuration");
const policy_decorator_1 = require("../decorator/policy.decorator");
const lodash_1 = require("lodash");
let TokenAuthGuard = class TokenAuthGuard {
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const token = (0, lodash_1.get)(request, 'headers.auth-token');
        if (!token) {
            throw new common_1.UnauthorizedException('auth-token is missing from the request header');
        }
        const policy = this.reflector.get(policy_decorator_1.POLICY_KEY, context.getHandler());
        if (!policy) {
            return true;
        }
        return this.checkAuthToken(policy, token);
    }
    checkAuthToken(policy, token) {
        return (0, lodash_1.get)(configuration_1.configuration, policy) === token;
    }
};
TokenAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], TokenAuthGuard);
exports.TokenAuthGuard = TokenAuthGuard;
//# sourceMappingURL=token-auth.guard.js.map