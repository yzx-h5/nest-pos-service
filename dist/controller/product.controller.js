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
exports.PorductController = void 0;
const rxjs_1 = require("rxjs");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const domain_1 = require("../domain");
const product_service_1 = require("../servise/product.service");
const model_1 = require("../joi-validation/model");
const logging_interceptor_1 = require("../interceptors/logging.interceptor");
const policies_guard_1 = require("../guard/policies.guard");
const common_2 = require("../utils/common");
const joi_validation_1 = require("../joi-validation/joi-validation");
const article_policy_handler_1 = require("../casl/article.policy.handler");
const jwt_auth_guard_1 = require("../guard/jwt-auth.guard");
const BaseApiResponse_1 = require("../domain/swagger/BaseApiResponse");
let PorductController = class PorductController {
    constructor(productService) {
        this.productService = productService;
    }
    getUserAll(body) {
        const observable = (0, rxjs_1.from)(this.productService.query(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    getById(body) {
        const observable = (0, rxjs_1.from)(this.productService.findOne(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    create(body, request) {
        const observable = (0, rxjs_1.from)(this.productService.create(body, request));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    update(body, request) {
        const observable = (0, rxjs_1.from)(this.productService.update(body, request));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    deleteOneById(body, request) {
        const observable = (0, rxjs_1.from)(this.productService.deleteOneById(body, request));
        return (0, common_2.throwControllerExceptions)(observable);
    }
};
__decorate([
    (0, common_1.Post)('query'),
    (0, swagger_1.ApiOperation)({ summary: '分页查询产品' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.PRODUCT_FINDALL)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.QueryTableModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.QueryTableModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], PorductController.prototype, "getUserAll", null);
__decorate([
    (0, common_1.Post)('getById'),
    (0, swagger_1.ApiOperation)({ summary: '根据pid查询产品' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.PRODUCT_GETBYID)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.GetByPidModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.GetByPidModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], PorductController.prototype, "getById", null);
__decorate([
    (0, common_1.Post)('create'),
    (0, swagger_1.ApiOperation)({ summary: '创建产品' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.PRODUCT_CREATE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.ProductModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.ProductModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], PorductController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('update'),
    (0, swagger_1.ApiOperation)({ summary: '更新产品' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.PRODUCT_CREATE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.ProductModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.ProductModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], PorductController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('delete'),
    (0, swagger_1.ApiOperation)({ summary: '删除产品' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.PRODUCT_DELETE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.DeleteByPidModel.schema)),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.DeleteByPidModel, Object]),
    __metadata("design:returntype", void 0)
], PorductController.prototype, "deleteOneById", null);
PorductController = __decorate([
    (0, swagger_1.ApiTags)('操作product集合'),
    (0, swagger_1.ApiHeader)({
        name: 'Authorization-Swagger',
        description: 'Access token',
        required: true,
    }),
    (0, common_1.Controller)('product'),
    __metadata("design:paramtypes", [product_service_1.ProductService])
], PorductController);
exports.PorductController = PorductController;
//# sourceMappingURL=product.controller.js.map