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
exports.ProductModel = void 0;
const swagger_1 = require("@nestjs/swagger");
const Joi = require("joi");
class ProductModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
ProductModel.schema = Joi.object({
    pid: Joi.string().required(),
    aid: Joi.string().optional(),
    applicantID: Joi.string().optional(),
    thumbnail: Joi.string().optional(),
    insureds: Joi.array().items(Joi.string()).optional(),
    proposers: Joi.array().items(Joi.string()).optional(),
    plan: Joi.array().items(Joi.object()).optional(),
    productName: Joi.string().optional(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '产品ID',
        example: '12345',
    }),
    __metadata("design:type", String)
], ProductModel.prototype, "pid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '应用ID',
        example: 'abc123',
        required: false,
    }),
    __metadata("design:type", String)
], ProductModel.prototype, "aid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '申请人ID',
        example: 'applicant123',
        required: false,
    }),
    __metadata("design:type", String)
], ProductModel.prototype, "applicantID", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '缩略图URL',
        example: 'http://example.com/thumbnail.jpg',
        required: false,
    }),
    __metadata("design:type", String)
], ProductModel.prototype, "thumbnail", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '被保险人列表',
        type: [String],
        example: ['insured1', 'insured2'],
        required: false,
    }),
    __metadata("design:type", Array)
], ProductModel.prototype, "insureds", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '投保人列表',
        type: [String],
        example: ['proposer1', 'proposer2'],
        required: false,
    }),
    __metadata("design:type", Array)
], ProductModel.prototype, "proposers", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '计划列表',
        type: [String],
        example: ['plan1', 'plan2'],
        required: false,
    }),
    __metadata("design:type", Array)
], ProductModel.prototype, "plan", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '产品名称',
        example: 'Health Insurance Plan',
        required: false,
    }),
    __metadata("design:type", String)
], ProductModel.prototype, "productName", void 0);
exports.ProductModel = ProductModel;
//# sourceMappingURL=create-product.js.map