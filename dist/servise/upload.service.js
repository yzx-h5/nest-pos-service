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
exports.UploadService = void 0;
const common_1 = require("@nestjs/common");
const common_error_1 = require("../error/common.error");
const file_dao_1 = require("../db/service/file-dao");
let UploadService = class UploadService {
    constructor(fileDAO) {
        this.fileDAO = fileDAO;
    }
    async uploadDocument(file) {
        try {
            const result = await this.fileDAO.findOneAndUpdate(file);
            return result;
        }
        catch (error) {
            if (error instanceof common_error_1.RegistrationError) {
                throw new common_error_1.RegistrationError(error.message);
            }
            throw new Error(error.message);
        }
    }
    async getDocument(body) {
        try {
            const { docId } = body;
            const result = await this.fileDAO.getByDocId(docId);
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
            const { docId } = body;
            const result = await this.fileDAO.deleteByDocId(docId);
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
UploadService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [file_dao_1.FileDAO])
], UploadService);
exports.UploadService = UploadService;
//# sourceMappingURL=upload.service.js.map