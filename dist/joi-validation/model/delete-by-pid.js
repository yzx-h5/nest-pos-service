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
exports.DeleteByPidModel = void 0;
const swagger_1 = require("@nestjs/swagger");
const Joi = require("joi");
class DeleteByPidModel {
    static validate(data) {
        const { error, value } = this.schema.validate(data);
        if (error) {
            throw new Error(`Validation failed: ${error.message}`);
        }
        return value;
    }
}
DeleteByPidModel.schema = Joi.object({
    pid: Joi.string().required(),
});
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '产品id',
        example: '001',
    }),
    __metadata("design:type", String)
], DeleteByPidModel.prototype, "pid", void 0);
exports.DeleteByPidModel = DeleteByPidModel;
//# sourceMappingURL=delete-by-pid.js.map