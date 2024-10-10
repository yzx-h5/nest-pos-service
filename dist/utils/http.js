"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.post = exports.get = void 0;
const axios_1 = require("axios");
const lodash_1 = require("lodash");
const common_1 = require("@nestjs/common");
const configuration_1 = require("../configuration");
const createInstance = (baseURL) => {
    const logger = new common_1.Logger('http');
    const instance = axios_1.default.create({
        baseURL,
        timeout: configuration_1.configuration.apiTimeout,
    });
    instance.interceptors.response.use((response) => {
        return response;
    }, (error) => {
        if (error.response) {
            logger.warn('Error Response:', error.response);
        }
        else if (error.request) {
            logger.warn('Error Request:', error.request);
        }
        else {
            logger.warn('Error Message:', error.message);
        }
        return Promise.reject(error);
    });
    return instance;
};
const get = async (baseURL, url, params, headers) => {
    const instance = createInstance(baseURL);
    headers.Connection = configuration_1.configuration.httpsKeepAlive ? 'keep-alive' : 'close';
    const response = await instance.get(url, { params, headers });
    return (0, lodash_1.get)(response, 'data');
};
exports.get = get;
const post = async (baseURL, url, data, headers) => {
    const instance = createInstance(baseURL);
    headers.Connection = configuration_1.configuration.httpsKeepAlive ? 'keep-alive' : 'close';
    const response = await instance.post(url, data, {
        headers,
    });
    return (0, lodash_1.get)(response, 'data');
};
exports.post = post;
//# sourceMappingURL=http.js.map