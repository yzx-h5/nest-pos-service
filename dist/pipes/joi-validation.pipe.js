"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JoiValidationPipe = void 0;
const common_1 = require("@nestjs/common");
const common_error_1 = require("../error/common.error");
let JoiValidationPipe = class JoiValidationPipe {
    transform(value, metadata) {
        const metatype = metadata.metatype;
        const joiValidation = new metatype();
        if (joiValidation.schema) {
            const schema = joiValidation.schema();
            const valid = schema.validate(value, {
                allowUnknown: true,
            });
            if (valid.error) {
                throw new common_error_1.RequestParamsError(valid.error.message);
            }
            return valid.value;
        }
        else if (joiValidation.validate) {
            joiValidation.validate(value);
            return;
        }
        return value;
    }
};
JoiValidationPipe = __decorate([
    (0, common_1.Injectable)()
], JoiValidationPipe);
exports.JoiValidationPipe = JoiValidationPipe;
//# sourceMappingURL=joi-validation.pipe.js.map