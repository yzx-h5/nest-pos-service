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
exports.LoginModel = void 0;
const Joi = require("joi");
const swagger_1 = require("@nestjs/swagger");
class LoginModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`验证失败: ${error.message}`);
        }
        return value;
    }
}
LoginModel.schema = Joi.object({
    username: Joi.string(),
    email: Joi.string().email(),
    password: Joi.string().required(),
}).or('username', 'email');
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: '用户的电子邮件地址',
        example: 'qq458247220@126.com',
    }),
    __metadata("design:type", String)
], LoginModel.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户的密码',
        example: 'U2FsdGVkX1/yUF04lRB8XRMjyrbzD5MqSdL9Pex8SrQ=',
    }),
    __metadata("design:type", String)
], LoginModel.prototype, "password", void 0);
exports.LoginModel = LoginModel;
//# sourceMappingURL=login.js.map