"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailManager = void 0;
const http_1 = require("../utils/http");
const configuration_1 = require("../configuration");
class EmailManager {
    async sendEmailHttp(url, data) {
        const res = await (0, http_1.post)(configuration_1.configuration.emailServicePath, url, data, {
            'auth-token': configuration_1.configuration.emailAuthToken,
        });
        return res;
    }
}
exports.EmailManager = EmailManager;
//# sourceMappingURL=email-manager.js.map