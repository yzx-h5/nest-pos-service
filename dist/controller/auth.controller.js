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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const rxjs_1 = require("rxjs");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const model_1 = require("../joi-validation/model");
const auth_service_1 = require("../servise/auth.service");
const logging_interceptor_1 = require("../interceptors/logging.interceptor");
const common_2 = require("../utils/common");
const joi_validation_1 = require("../joi-validation/joi-validation");
const policy_decorator_1 = require("../decorator/policy.decorator");
const token_auth_guard_1 = require("../guard/token-auth.guard");
const BaseApiResponse_1 = require("../domain/swagger/BaseApiResponse");
let AuthController = class AuthController {
    constructor(authService) {
        this.authService = authService;
    }
    sendEmail(body) {
        const observable = (0, rxjs_1.from)(this.authService.sendEmail(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    register(body, res) {
        const observable = (0, rxjs_1.from)(this.authService.register(body, res));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    emailLogin(body, res) {
        const observable = (0, rxjs_1.from)(this.authService.emailLogin(body, res));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    async create(body, req, res) {
        const observable = (0, rxjs_1.from)(this.authService.login(body, req, res));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    retrievePassword(body, res) {
        const observable = (0, rxjs_1.from)(this.authService.retrievePassword(body, res));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    async logout(req, res) {
        const observable = (0, rxjs_1.from)(this.authService.logout(req, res));
        return (0, common_2.throwControllerExceptions)(observable);
    }
};
__decorate([
    (0, common_1.Post)('sendEmail'),
    (0, swagger_1.ApiOperation)({ summary: '发送邮箱验证码' }),
    (0, swagger_1.ApiHeader)({
        name: 'auth-token',
        description: 'jqeehdacckaojlopnb~~',
        required: true,
    }),
    (0, common_1.UseGuards)(token_auth_guard_1.TokenAuthGuard),
    (0, policy_decorator_1.Policy)('emailAuthToken'),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.EmailModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.EmailModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], AuthController.prototype, "sendEmail", null);
__decorate([
    (0, common_1.Post)('register'),
    (0, swagger_1.ApiOperation)({ summary: '邮箱注册' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.RegisterModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.RegisterModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], AuthController.prototype, "register", null);
__decorate([
    (0, common_1.Post)('emailLogin'),
    (0, swagger_1.ApiOperation)({ summary: '邮箱验证码登陆' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.EmailLoginModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.EmailLoginModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], AuthController.prototype, "emailLogin", null);
__decorate([
    (0, common_1.Post)('login'),
    (0, swagger_1.ApiOperation)({ summary: '账号/邮箱登陆' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.LoginModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.LoginModel, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('retrievePassword'),
    (0, swagger_1.ApiOperation)({ summary: '修改密码' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.RetrievePasswordModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.RetrievePasswordModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], AuthController.prototype, "retrievePassword", null);
__decorate([
    (0, common_1.Post)('logout'),
    (0, swagger_1.ApiHeader)({
        name: 'Authorization-Swagger',
        description: 'Access token',
        required: true,
    }),
    (0, swagger_1.ApiOperation)({ summary: '退出登陆' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.LoginModel.schema)),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
AuthController = __decorate([
    (0, swagger_1.ApiTags)('注册登录'),
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
exports.AuthController = AuthController;
//# sourceMappingURL=auth.controller.js.map