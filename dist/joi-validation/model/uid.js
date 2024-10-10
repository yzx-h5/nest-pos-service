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
exports.UserIdModel = void 0;
const Joi = require("joi");
const mongoose_1 = require("mongoose");
const swagger_1 = require("@nestjs/swagger");
const { ObjectId } = mongoose_1.Types;
class UserIdModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
UserIdModel.schema = Joi.object({
    id: Joi.string()
        .custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            throw new Error('Requires ObjectId format');
        }
        return value;
    })
        .required(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '用户的唯一标识符，必须是有效的 ObjectId 格式',
        example: '60d5f60b3b67f7f2d1b1d2e1',
    }),
    __metadata("design:type", String)
], UserIdModel.prototype, "id", void 0);
exports.UserIdModel = UserIdModel;
//# sourceMappingURL=uid.js.map