"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processImage = exports.checkCaptcha = exports.decryptPassword = exports.generatePhotoFileName = exports.throwControllerExceptions = exports.handleResponse = exports.getJWT = exports.getJwtUserInfo = exports.comparePasswords = exports.hashPassword = exports.generateUniqueAccount = void 0;
const sharp_1 = require("sharp");
const cryptoJS = require("crypto-js");
const lodash_1 = require("lodash");
const bcryptjs_1 = require("bcryptjs");
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const configuration_1 = require("../configuration");
const fmt_response_1 = require("./fmt-response");
const common_error_1 = require("../error/common.error");
async function generateUniqueAccount() {
    const year = new Date().getFullYear().toString();
    const randomPart = Math.floor(1000000 + Math.random() * 9000000).toString();
    const seconds = Math.floor(new Date().getTime() / 1000)
        .toString()
        .substr(-2);
    const result = (year + randomPart + seconds).substring(2);
    return result;
}
exports.generateUniqueAccount = generateUniqueAccount;
async function hashPassword(password) {
    try {
        const result = await (0, bcryptjs_1.genSalt)(10);
        return await (0, bcryptjs_1.hash)(password, result);
    }
    catch (error) {
        throw error;
    }
}
exports.hashPassword = hashPassword;
async function comparePasswords(inputPassword, hashedPassword) {
    try {
        const isMatch = await (0, bcryptjs_1.compare)(inputPassword, hashedPassword);
        return isMatch;
    }
    catch (error) {
        throw error;
    }
}
exports.comparePasswords = comparePasswords;
async function getJwtUserInfo(param) {
    return (0, lodash_1.pick)(param, [
        '_id',
        'email',
        'role',
        'username',
        'realName',
        'uiSecItemList',
    ]);
}
exports.getJwtUserInfo = getJwtUserInfo;
async function getJWT(req) {
    if (!req)
        return;
    const tokenWithBearer = (0, lodash_1.get)(req, 'headers.authorization') || (0, lodash_1.get)(req, 'query.token') || (0, lodash_1.get)(req, 'headers.authorization-swagger');
    if (!tokenWithBearer) {
        throw new common_1.UnauthorizedException('No token provided');
    }
    const [, token] = tokenWithBearer.split('Bearer ');
    if (token) {
        return token;
    }
    const tokenFromBody = (0, lodash_1.get)(req, 'query.token');
    if (tokenFromBody) {
        return tokenFromBody;
    }
}
exports.getJWT = getJWT;
function handleResponse(param) {
    const { res, statusCode, message } = param;
    res.status(statusCode).json({ statusCode, message });
    return;
}
exports.handleResponse = handleResponse;
function throwControllerExceptions(observable, type, res) {
    const result = observable.pipe((0, operators_1.timeout)(configuration_1.configuration.apiTimeout), (0, operators_1.map)((data) => {
        if (type === 'document') {
            const base64String = (0, lodash_1.get)(data, 'data');
            if (!base64String) {
                res.send();
                return;
            }
            const fileBuffer = Buffer.from(base64String, 'base64');
            const fileType = (0, lodash_1.get)(data, 'type');
            res.setHeader('Content-Type', fileType);
            const fileName = (0, lodash_1.get)(data, 'name');
            res.setHeader('Content-Disposition', `inline; filename=${fileName}`);
            res.send(fileBuffer);
        }
        return fmt_response_1.FmtResponse.success(data);
    }), (0, operators_1.catchError)((err) => {
        switch (err.name) {
            case 'TimeoutError':
                throw new common_error_1.ApiTimeoutError();
            case 'RegistrationError':
                throw new common_error_1.RegistrationError(err === null || err === void 0 ? void 0 : err.message);
            default:
                throw new common_error_1.UnknownError(err === null || err === void 0 ? void 0 : err.message);
        }
    }));
    return result;
}
exports.throwControllerExceptions = throwControllerExceptions;
function generatePhotoFileName(str) {
    if (!(0, lodash_1.isString)(str) || !/[\u4E00-\u9FA5]/.test(str))
        return str;
    const regex = /\.[^.]*$/;
    const match = str.match(regex);
    const extension = match[0].substring(1);
    return `photo.${extension}`;
}
exports.generatePhotoFileName = generatePhotoFileName;
function decryptPassword(encryptedPassword) {
    const decryptedBytes = cryptoJS.AES.decrypt(encryptedPassword, configuration_1.configuration.secretKey);
    const decryptedPassword = decryptedBytes.toString(cryptoJS.enc.Utf8);
    return decryptedPassword;
}
exports.decryptPassword = decryptPassword;
function checkCaptcha(redisCode, code) {
    if (!redisCode) {
        throw new common_error_1.RegistrationError('Captcha not valid');
    }
    if (redisCode !== code.toString()) {
        throw new common_error_1.RegistrationError('Captcha not correct');
    }
}
exports.checkCaptcha = checkCaptcha;
async function processImage(buffer, fileType, width = 800, quality = 90, format = 'jpeg') {
    try {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(fileType)) {
            return buffer;
        }
        const imageSizeInMB = buffer.length / (1024 * 1024);
        if (imageSizeInMB <= 1) {
            return buffer;
        }
        const image = (0, sharp_1.default)(buffer);
        image.resize({ width, fit: 'inside', withoutEnlargement: true });
        switch (format) {
            case 'jpeg':
                image.jpeg({ quality });
                break;
            case 'png':
                image.png();
                break;
            case 'webp':
                image.webp({ quality });
                break;
            default:
                throw new Error('Unsupported format');
        }
        return await image.toBuffer();
    }
    catch (error) {
        throw new Error(`Image processing failed: ${error.message}`);
    }
}
exports.processImage = processImage;
//# sourceMappingURL=common.js.map