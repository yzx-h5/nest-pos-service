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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadController = void 0;
const rxjs_1 = require("rxjs");
const multer_1 = require("multer");
const common_1 = require("@nestjs/common");
const logging_interceptor_1 = require("../interceptors/logging.interceptor");
const swagger_1 = require("@nestjs/swagger");
const platform_express_1 = require("@nestjs/platform-express");
const domain_1 = require("../domain");
const upload_service_1 = require("../servise/upload.service");
const joi_validation_1 = require("../joi-validation/joi-validation");
const common_2 = require("../utils/common");
const model_1 = require("../joi-validation/model");
const jwt_auth_guard_1 = require("../guard/jwt-auth.guard");
const policies_guard_1 = require("../guard/policies.guard");
const article_policy_handler_1 = require("../casl/article.policy.handler");
const BaseApiResponse_1 = require("../domain/swagger/BaseApiResponse");
let UploadController = class UploadController {
    constructor(uploadService) {
        this.uploadService = uploadService;
    }
    uploadDocument(file) {
        const observable = (0, rxjs_1.from)(this.uploadService.uploadDocument(file));
        return (0, common_2.throwControllerExceptions)(observable);
    }
    getDocument(body, res) {
        const observable = (0, rxjs_1.from)(this.uploadService.getDocument(body));
        return (0, common_2.throwControllerExceptions)(observable, 'document', res);
    }
    deleteOneById(body) {
        const observable = (0, rxjs_1.from)(this.uploadService.deleteOneById(body));
        return (0, common_2.throwControllerExceptions)(observable);
    }
};
__decorate([
    (0, common_1.Post)('uploadDocument'),
    (0, swagger_1.ApiOperation)({ summary: '上传文件' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.FILE_UPLOADDOCUMENT)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.UploadModel.schema)),
    (0, swagger_1.ApiBody)({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    }),
    __param(0, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_a = typeof multer_1.File !== "undefined" && multer_1.File) === "function" ? _a : Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], UploadController.prototype, "uploadDocument", null);
__decorate([
    (0, common_1.Get)('get'),
    (0, swagger_1.ApiOperation)({ summary: '获取文件' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.FILE_GET)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.DocIdModel.schema)),
    __param(0, (0, common_1.Query)('docId')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.DocIdModel, Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], UploadController.prototype, "getDocument", null);
__decorate([
    (0, common_1.Delete)('delete'),
    (0, swagger_1.ApiOperation)({ summary: '根据docId删除文件' }),
    (0, swagger_1.ApiCreatedResponse)({ type: BaseApiResponse_1.BaseApiResponse }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.UseGuards)(policies_guard_1.PoliciesGuard),
    (0, policies_guard_1.CheckPolicies)(new article_policy_handler_1.ArticlePolicyHandler(domain_1.Action.FILE_DELETE)),
    (0, common_1.UseInterceptors)(logging_interceptor_1.LoggingInterceptor),
    (0, common_1.HttpCode)(200),
    (0, common_1.UsePipes)(new joi_validation_1.JoiValidationPipe(model_1.DocIdModel.schema)),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [model_1.DocIdModel]),
    __metadata("design:returntype", rxjs_1.Observable)
], UploadController.prototype, "deleteOneById", null);
UploadController = __decorate([
    (0, swagger_1.ApiTags)('操作文件集合'),
    (0, swagger_1.ApiHeader)({
        name: 'Authorization-Swagger',
        description: 'Access token',
        required: true,
    }),
    (0, common_1.Controller)('file'),
    __metadata("design:paramtypes", [upload_service_1.UploadService])
], UploadController);
exports.UploadController = UploadController;
//# sourceMappingURL=upload.controller.js.map