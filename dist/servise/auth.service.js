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
exports.AuthService = void 0;
const lodash_1 = require("lodash");
const uuid = require("uuid");
const common_1 = require("@nestjs/common");
const configuration_1 = require("../configuration");
const jwt_auth_service_1 = require("./jwt.auth.service");
const redis_service_1 = require("./redis.service");
const common_error_1 = require("../error/common.error");
const email_manager_1 = require("../manager/email-manager");
const user_dao_1 = require("../db/service/user-dao");
const common_2 = require("../utils/common");
const common_3 = require("../utils/common");
let AuthService = class AuthService extends email_manager_1.EmailManager {
    constructor(jwtAuthService, redisService, userDAO) {
        super();
        this.jwtAuthService = jwtAuthService;
        this.redisService = redisService;
        this.userDAO = userDAO;
    }
    async sendEmail(body) {
        try {
            const { email } = body;
            const key = uuid.v4();
            const code = Math.floor(100000 + Math.random() * 900000).toString();
            console.log(code);
            await this.sendEmailHttp('/sendEmail', { title: 'Verification Code', message: `Your verification code is: ${code}`, email });
            await this.redisService.setKeyWithExpiration(email + key, code, configuration_1.configuration.codeTimeout);
            return key;
        }
        catch (error) {
            throw new common_error_1.RegistrationError(error.message);
        }
    }
    async registerByEmail(body) {
        const { email, code, sessionID, password: reqPassword } = body;
        const password = (0, common_3.decryptPassword)(reqPassword);
        const redisCode = await this.redisService.get(email + sessionID);
        await (0, common_3.checkCaptcha)(redisCode, code);
        const username = await (0, common_3.generateUniqueAccount)();
        const existingUser = await this.userDAO.getByEmail(body);
        if (existingUser) {
            throw new common_error_1.RegistrationError('Email already registered');
        }
        const result = await this.userDAO.create({
            email,
            username,
            password: await (0, common_3.hashPassword)(password),
        });
        return result;
    }
    async register(body, res) {
        try {
            const { email } = body;
            const data = await this.registerByEmail(body);
            const token = await this.generateToken(Object.assign(Object.assign({}, data), { email }));
            res.header('Authorization', `Bearer ${token}`);
            res.status(200).json({
                statusCode: 200,
                message: 'Registration Success',
                token,
                data,
            });
            return;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                (0, common_3.handleResponse)({ res, statusCode: 401, message: error.message });
                return;
            }
            throw new Error(error.message);
        }
    }
    async emailLogin(body, res) {
        try {
            const { email, code, sessionID } = body;
            const redisCode = await this.redisService.get(email + sessionID);
            await (0, common_3.checkCaptcha)(redisCode, code);
            const existingUser = await this.userDAO.getByEmail(body);
            if (!existingUser) {
                (0, common_3.handleResponse)({
                    res,
                    statusCode: 401,
                    message: 'Email is not registered, please register.',
                });
                return;
            }
            const token = await this.generateToken(Object.assign(Object.assign({}, existingUser), { email }));
            res.header('Authorization', `Bearer ${token}`);
            res.status(200).json({
                statusCode: 200,
                message: 'Login Success',
                token,
                data: (0, lodash_1.pick)(existingUser, [
                    'createdTime',
                    'email',
                    'role',
                    'realName',
                    'updatedTime',
                    'username',
                    'realName',
                    '_id',
                ]),
            });
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async retrievePassword(body, res) {
        try {
            const { email, code, sessionID, password: reqPassword } = body;
            const redisCode = await this.redisService.get(email + sessionID);
            await (0, common_3.checkCaptcha)(redisCode, code);
            const password = (0, common_3.decryptPassword)(reqPassword);
            const existingUser = await this.userDAO.getByEmail(body);
            if (!existingUser) {
                (0, common_3.handleResponse)({
                    res,
                    statusCode: 401,
                    message: 'Email is not registered, please register.',
                });
                return;
            }
            const result = await this.userDAO.updatePassByEmail({
                email,
                password: await (0, common_3.hashPassword)(password),
            });
            if (result.matchedCount) {
                (0, common_3.handleResponse)({
                    res,
                    statusCode: 200,
                    message: 'Password changed successfully',
                });
                await this.sendEmailHttp('/sendEmail', { title: 'nest', message: 'Your password has been changed, please note that it was done in person.', email });
            }
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async login(body, req, res) {
        try {
            const { username, email, password: reqPassword } = body;
            const password = (0, common_3.decryptPassword)(reqPassword);
            let existingUser;
            if (username) {
                existingUser = await this.checkExistingUser(res, 'username', username);
                if (!existingUser)
                    return;
            }
            if (email) {
                existingUser = await this.checkExistingUser(res, 'email', email);
                if (!existingUser)
                    return;
            }
            if (!existingUser) {
                throw new common_error_1.RegistrationError('User not found');
            }
            const isPassword = await (0, common_3.comparePasswords)(password, (0, lodash_1.get)(existingUser, 'password'));
            if (!isPassword) {
                throw new common_error_1.RegistrationError('Incorrect password');
            }
            const userInfo = (0, lodash_1.pick)(existingUser, [
                '_id',
                'email',
                'role',
                'username',
                'realName',
                'uiSecItemList',
                'avatar'
            ]);
            const token = await this.generateToken(userInfo);
            req.session.user = userInfo;
            res.header('Authorization', `Bearer ${token}`);
            res.status(200).json({
                statusCode: 200,
                message: 'Login Success',
                token,
                data: userInfo,
            });
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                (0, common_3.handleResponse)({ res, statusCode: 401, message: error.message });
                return;
            }
            throw new Error(error.message);
        }
    }
    async logout(req, res) {
        try {
            const token = await (0, common_2.getJWT)(req);
            await this.jwtAuthService.invalidateToken(token);
            req.session.user = null;
            (0, common_3.handleResponse)({ res, statusCode: 200, message: 'Logout success' });
            return;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async checkExistingUser(res, field, value) {
        const existingUser = await this.userDAO.getByAggregate({
            [field]: value,
        });
        if ((0, lodash_1.isEmpty)(existingUser)) {
            (0, common_3.handleResponse)({
                res,
                statusCode: 401,
                message: `${field === 'username'
                    ? 'Account is not registered, please register.'
                    : 'Email is not registered, please register.'}`,
            });
            return;
        }
        if ((0, lodash_1.get)(existingUser, '0.role') === 'closed') {
            (0, common_3.handleResponse)({
                res,
                statusCode: 401,
                message: 'The account has been banned',
            });
            return;
        }
        return (0, lodash_1.get)(existingUser, '0');
    }
    async generateToken(param) {
        const userInfo = await (0, common_3.getJwtUserInfo)(param);
        const token = await this.jwtAuthService.signPayload(userInfo);
        return token;
    }
};
AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [jwt_auth_service_1.JwtAuthService,
        redis_service_1.RedisService,
        user_dao_1.UserDAO])
], AuthService);
exports.AuthService = AuthService;
//# sourceMappingURL=auth.service.js.map