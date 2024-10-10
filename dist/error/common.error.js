"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RegistrationError = exports.UnknownError = exports.ApiTimeoutError = exports.RequestParamsError = exports.CommonError = void 0;
class CommonError {
    constructor(name, message, stack) {
        this.name = name;
        this.message = message;
        this.stack = stack;
    }
}
exports.CommonError = CommonError;
class RequestParamsError extends CommonError {
    constructor(message, statck) {
        super('RequestParamsError', message, statck);
    }
}
exports.RequestParamsError = RequestParamsError;
class ApiTimeoutError extends CommonError {
    constructor(message, statck) {
        super('ApiTimeoutError', message, statck);
    }
}
exports.ApiTimeoutError = ApiTimeoutError;
class UnknownError extends CommonError {
    constructor(message, statck) {
        super('UnknownError', message, statck);
    }
}
exports.UnknownError = UnknownError;
class RegistrationError extends CommonError {
    constructor(message, statck) {
        super('RegistrationError', message, statck);
    }
}
exports.RegistrationError = RegistrationError;
//# sourceMappingURL=common.error.js.map