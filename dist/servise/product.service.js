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
exports.ProductService = void 0;
const lodash_1 = require("lodash");
const common_1 = require("@nestjs/common");
const common_error_1 = require("../error/common.error");
const product_dao_1 = require("../db/service/product-dao");
let ProductService = class ProductService {
    constructor(productDAO) {
        this.productDAO = productDAO;
    }
    async findOne(body) {
        try {
            const { pid } = body;
            const result = await this.productDAO.getByPid(pid);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async query(body) {
        try {
            const result = await this.productDAO.query(body);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async create(body, request) {
        try {
            const { id: uid } = (0, lodash_1.get)(request, 'user');
            const result = await this.productDAO.upsertByPid(body, uid);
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
    async update(body, request) {
        try {
            const { id: uid } = (0, lodash_1.get)(request, 'user');
            const result = await this.productDAO.updateByPid(body, uid);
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
    async deleteOneById(body, request) {
        try {
            const { pid } = body;
            const { id: uid } = (0, lodash_1.get)(request, 'user');
            const result = await this.productDAO.deleteByPid(pid, uid);
            if (result.deletedCount === 1) {
                return true;
            }
            throw new common_error_1.RegistrationError('No products found');
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
};
ProductService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [product_dao_1.ProductDAO])
], ProductService);
exports.ProductService = ProductService;
//# sourceMappingURL=product.service.js.map