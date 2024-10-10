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
exports.UserController = void 0;
const rxjs_1 = require("rxjs");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const domain_1 = require("../domain");
const common_2 = require("../utils/common");
const user_service_1 = require("../servise/user.service");
const logging_interceptor_1 = require("../interceptors/logging.interceptor");
const joi_validation_1 = require("../joi-validation/joi-validation");
const policies_guard_1 = require("../guard/policies.guard");
const model_1 = require("../joi-validation/model");
const jwt_auth_guard_1 = require("../guard/jwt-auth.guard");
const article_policy_handler_1 = require("../casl/article.policy.handler");
const create_user_1 = require("../joi-validation/model/create-user");
const BaseApiResponse_1 = require("../domain/swagger/BaseApiResponse");
let UserController = class UserController {
    constructor(userService) {
        this.userService = userService;
    }
    getUserAll(body) {
        const observable = (0, rxjs_1.from)(this.userService.query(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    getById(body) {
        const observable = (0, rxjs_1.from)(this.userService.findOne(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    create(body) {
        const observable = (0, rxjs_1.from)(this.userService.create(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    addCompetence(body) {
        const observable = (0, rxjs_1.from)(this.userService.addCompetence(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    deleteCompetence(body) {
        const observable = (0, rxjs_1.from)(this.userService.deleteCompetence(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    deleteOneById(body) {
        const observable = (0, rxjs_1.from)(this.userService.deleteOneById(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
};
__decorate([
    (0, common_1.Post)('query'),
    (0, swagger_1.ApiOperation)({ summary: '分页查询用户' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_FINDALL)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.QueryTableModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.QueryTableModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UserController.prototype, "getUserAll", null);
__decorate([
    (0, common_1.Post)('getById'),
    (0, swagger_1.ApiOperation)({ summary: '根据id查询用户' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_GETBYID)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.UserIdModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.UserIdModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UserController.prototype, "getById", null);
__decorate([
    (0, common_1.Post)('create'),
    (0, swagger_1.ApiOperation)({ summary: '创建用户' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_CREATE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(create_user_1.UserModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_user_1.UserModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UserController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('addCompetence'),
    (0, swagger_1.ApiOperation)({ summary: '添加API权限' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_ADD_COMPETENCE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.CompetenceModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.CompetenceModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UserController.prototype, "addCompetence", null);
__decorate([
    (0, common_1.Post)('deleteCompetence'),
    (0, swagger_1.ApiOperation)({ summary: '删除API权限' }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_DELETE_COMPETENCE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.CompetenceModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.CompetenceModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UserController.prototype, "deleteCompetence", null);
__decorate([
    (0, common_1.Delete)('delete'),
    (0, swagger_1.ApiOperation)({ summary: '删除用户' }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.USER_DELETE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.UserIdModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.UserIdModel]),
    __metadata("design:returntype", void 0)
], UserController.prototype, "deleteOneById", null);
UserController = __decorate([
    (0, swagger_1.ApiTags)('操作user集合'),
    (0, swagger_1.ApiHeader)({
        name: 'Authorization-Swagger',
        description: 'Access token',
        required: true,
    }),
    (0, common_1.Controller)('user'),
    __metadata("design:paramtypes", [user_service_1.UserService])
], UserController);
exports.UserController = UserController;
//# sourceMappingURL=user.controller.js.map