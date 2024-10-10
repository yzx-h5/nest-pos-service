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
exports.CompetenceModel = void 0;
const swagger_1 = require("@nestjs/swagger");
const Joi = require("joi");
const mongoose_1 = require("mongoose");
const { ObjectId } = mongoose_1.Types;
class CompetenceModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
CompetenceModel.schema = Joi.object({
    id: Joi.string()
        .custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            throw new Error('Requires ObjectId format');
        }
        return value;
    })
        .required(),
    uiSecItemList: Joi.array().required(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '唯一标识符 (ObjectId 格式)',
        example: '60d5f8e2f4b9a18f35d8e1e1',
    }),
    __metadata("design:type", String)
], CompetenceModel.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '接口kye数组,还未在DB中添加（待定）',
        example: ["USER>COMPETENCE", "USER>FINDALL", "FILE>UPLOADDOCUMENT", "FILE>GET"],
    }),
    __metadata("design:type", Array)
], CompetenceModel.prototype, "uiSecItemList", void 0);
exports.CompetenceModel = CompetenceModel;
//# sourceMappingURL=competence.js.map