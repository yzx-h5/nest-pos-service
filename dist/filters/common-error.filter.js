"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommonErrorFilter = void 0;
const common_1 = require("@nestjs/common");
const common_error_1 = require("../error/common.error");
const fmt_response_1 = require("../utils/fmt-response");
let CommonErrorFilter = class CommonErrorFilter {
    catch(error, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        let statusCode;
        switch (error.name) {
            case 'ApiTimeoutError':
                statusCode = fmt_response_1.StatusCode.TimeoutError;
                break;
            case 'RequestParamsError':
                statusCode = fmt_response_1.StatusCode.RequestParamsError;
                break;
            case 'RegistrationError':
                statusCode = fmt_response_1.StatusCode.RegistrationError;
                break;
            default:
                statusCode = fmt_response_1.StatusCode.InternalServerError;
                break;
        }
        response.status(200).json(fmt_response_1.FmtResponse.build({
            statusCode,
            message: error.message,
        }));
    }
};
CommonErrorFilter = __decorate([
    (0, common_1.Catch)(common_error_1.CommonError)
], CommonErrorFilter);
exports.CommonErrorFilter = CommonErrorFilter;
//# sourceMappingURL=common-error.filter.js.map