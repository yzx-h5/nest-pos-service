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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileDAO = void 0;
const mongoose_1 = require("mongoose");
const uuid_1 = require("uuid");
const mongoose_2 = require("@nestjs/mongoose");
const mongo_utils_1 = require("../../utils/mongo-utils");
const common_1 = require("../../utils/common");
let FileDAO = class FileDAO {
    constructor(fileModel) {
        this.fileModel = fileModel;
    }
    async findOneAndUpdate(body) {
        const { originalname, mimetype, buffer, size } = body;
        const session = await this.fileModel.startSession();
        const docId = (0, uuid_1.v4)();
        const processedBuffer = await (0, common_1.processImage)(buffer, mimetype);
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.fileModel
                .findOneAndUpdate({ docId }, {
                $set: {
                    name: (0, common_1.generatePhotoFileName)(originalname),
                    type: mimetype,
                    size,
                    data: processedBuffer,
                },
            }, { new: true, upsert: true })
                .session(session)
                .lean()
                .exec();
        }, '', this.fileModel);
        return records;
    }
    async getByDocId(docId) {
        const session = await this.fileModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.fileModel
                .findOne({ docId })
                .session(session)
                .exec();
        }, '', this.fileModel);
        return records;
    }
    async deleteByDocId(docId) {
        let records;
        const session = await this.fileModel.startSession();
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.fileModel
                .deleteOne({ docId })
                .session(session)
                .exec();
        }, '', this.fileModel);
        return records;
    }
};
FileDAO = __decorate([
    __param(0, (0, mongoose_2.InjectModel)('Document')),
    __metadata("design:paramtypes", [mongoose_1.Model])
], FileDAO);
exports.FileDAO = FileDAO;
//# sourceMappingURL=file-dao.js.map