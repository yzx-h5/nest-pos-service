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
exports.RegisterModel = void 0;
const Joi = require("joi");
const swagger_1 = require("@nestjs/swagger");
class RegisterModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`验证失败: ${error.message}`);
        }
        return value;
    }
}
RegisterModel.schema = Joi.object({
    email: Joi.string().email().required(),
    code: Joi.number().required(),
    sessionID: Joi.string().required(),
    password: Joi.string().required(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户的电子邮件地址',
        example: 'user@example.com',
    }),
    __metadata("design:type", String)
], RegisterModel.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '验证码',
        example: 123456,
    }),
    __metadata("design:type", Number)
], RegisterModel.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '会话标识符',
        example: 'abcdef123456',
    }),
    __metadata("design:type", String)
], RegisterModel.prototype, "sessionID", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户的密码',
        example: 'password123',
    }),
    __metadata("design:type", String)
], RegisterModel.prototype, "password", void 0);
exports.RegisterModel = RegisterModel;
//# sourceMappingURL=register.js.map