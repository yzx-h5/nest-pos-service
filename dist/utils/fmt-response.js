"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FmtResponse = exports.respnseMessageMap = exports.StatusCode = void 0;
var StatusCode;
(function (StatusCode) {
    StatusCode[StatusCode["Success"] = 200] = "Success";
    StatusCode[StatusCode["RequestParamsError"] = 401] = "RequestParamsError";
    StatusCode[StatusCode["InternalServerError"] = 500] = "InternalServerError";
    StatusCode[StatusCode["TimeoutError"] = 504] = "TimeoutError";
    StatusCode[StatusCode["RegistrationError"] = 404] = "RegistrationError";
})(StatusCode = exports.StatusCode || (exports.StatusCode = {}));
exports.respnseMessageMap = new Map([
    [StatusCode.Success, 'Success'],
    [StatusCode.RequestParamsError, 'Request parameter error'],
    [StatusCode.InternalServerError, 'Service anomaly'],
    [StatusCode.TimeoutError, 'Service timeout'],
    [StatusCode.RegistrationError, 'Failure of an operation'],
]);
class FmtResponse {
    static success(data) {
        const statusCode = StatusCode.Success;
        return FmtResponse.build({ statusCode, data });
    }
    static build(params) {
        var _a;
        const { statusCode, message = (_a = exports.respnseMessageMap.get(statusCode)) !== null && _a !== void 0 ? _a : '', data = null, errors, } = params;
        return {
            statusCode,
            message,
            data,
            errors,
        };
    }
}
exports.FmtResponse = FmtResponse;
//# sourceMappingURL=fmt-response.js.map