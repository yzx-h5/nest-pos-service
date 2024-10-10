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
exports.QueryTableModel = void 0;
const swagger_1 = require("@nestjs/swagger");
const Joi = require("joi");
class QueryTableModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
QueryTableModel.schema = Joi.object({
    filters: Joi.object(),
    page: Joi.number().required(),
    pageSize: Joi.number().required(),
    sortBy: Joi.string().required(),
    sortOrder: Joi.string().required(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '过滤器',
        example: {},
    }),
    __metadata("design:type", Object)
], QueryTableModel.prototype, "filters", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '当前页码',
        example: 1,
    }),
    __metadata("design:type", Number)
], QueryTableModel.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '每页显示的数量',
        example: 10,
    }),
    __metadata("design:type", Number)
], QueryTableModel.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '排序字段',
        example: 'pid',
    }),
    __metadata("design:type", String)
], QueryTableModel.prototype, "sortBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '排序顺序',
        example: 'asc',
    }),
    __metadata("design:type", String)
], QueryTableModel.prototype, "sortOrder", void 0);
exports.QueryTableModel = QueryTableModel;
//# sourceMappingURL=query-table.js.map