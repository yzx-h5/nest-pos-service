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
exports.UserModel = void 0;
const swagger_1 = require("@nestjs/swagger");
const Joi = require("joi");
const mongoose_1 = require("mongoose");
const { ObjectId } = mongoose_1.Types;
class UserModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
UserModel.schema = Joi.object({
    _id: Joi.string().custom((value, helpers) => {
        if (value && !ObjectId.isValid(value)) {
            return helpers.message('Requires ObjectId format');
        }
        return value;
    }).optional(),
    username: Joi.string().required(),
    realName: Joi.string(),
    uiSecItemList: Joi.array(),
    email: Joi.string().email().required(),
    role: Joi.string().optional(),
    avatar: Joi.string().optional(),
    password: Joi.string().required(),
    createdAt: Joi.date().optional(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户唯一标识符 (ObjectId 格式)',
        example: '60d5f8e2f4b9a18f35d8e1e1',
        required: false,
    }),
    __metadata("design:type", String)
], UserModel.prototype, "_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户名',
        example: 'john_doe',
    }),
    __metadata("design:type", String)
], UserModel.prototype, "username", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '电子邮件地址',
        example: 'john.doe@example.com',
    }),
    __metadata("design:type", String)
], UserModel.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户角色',
        example: 'admin',
        required: false,
    }),
    __metadata("design:type", String)
], UserModel.prototype, "role", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '接口kye数组,还未在DB中添加（待定）',
        example: ["USER>COMPETENCE", "USER>FINDALL", "FILE>UPLOADDOCUMENT", "FILE>GET"],
    }),
    __metadata("design:type", Array)
], UserModel.prototype, "uiSecItemList", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '头像 URL',
        example: 'http://example.com/avatar.jpg',
        required: false,
    }),
    __metadata("design:type", String)
], UserModel.prototype, "avatar", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '名称',
        example: '柠檬汽水',
        required: false,
    }),
    __metadata("design:type", String)
], UserModel.prototype, "realName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '密码',
        example: 'password123',
    }),
    __metadata("design:type", String)
], UserModel.prototype, "password", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '创建时间',
        example: '2024-08-08T00:00:00Z',
        required: false,
    }),
    __metadata("design:type", Date)
], UserModel.prototype, "createdAt", void 0);
exports.UserModel = UserModel;
//# sourceMappingURL=create-user.js.map