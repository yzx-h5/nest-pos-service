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
exports.UserService = void 0;
const common_1 = require("@nestjs/common");
const common_error_1 = require("../error/common.error");
const user_dao_1 = require("../db/service/user-dao");
let UserService = class UserService {
    constructor(userDAO) {
        this.userDAO = userDAO;
    }
    async query(body) {
        try {
            const result = await await this.userDAO.query(body);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async findOne(body) {
        try {
            const { id } = body;
            const result = await await this.userDAO.getById(id);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async deleteOneById(body) {
        try {
            const { id } = body;
            const result = await this.userDAO.deleteById(id);
            if (result.deletedCount === 1) {
                return true;
            }
            throw new common_error_1.RegistrationError('User not found');
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async create(body) {
        try {
            const result = await this.userDAO.upsertByEmail(body);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw error;
            }
            else {
                throw new Error(error.message);
            }
        }
    }
    async addCompetence(body) {
        try {
            const existingUser = await this.userDAO.findOneByID(body);
            if (!existingUser) {
                throw new common_error_1.RegistrationError('User not found');
            }
            const result = await this.userDAO.addUiSecItemListByID(body);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw error;
            }
            else {
                throw new Error(error.message);
            }
        }
    }
    async deleteCompetence(body) {
        try {
            const existingUser = await this.userDAO.findOneByID(body);
            if (!existingUser) {
                throw new common_error_1.RegistrationError('User not found');
            }
            const result = await this.userDAO.deleteUiSecItemListByID(body);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw error;
            }
            else {
                throw new Error(error.message);
            }
        }
    }
};
UserService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [user_dao_1.UserDAO])
], UserService);
exports.UserService = UserService;
//# sourceMappingURL=user.service.js.map