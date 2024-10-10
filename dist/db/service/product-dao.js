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
exports.ProductDAO = void 0;
const lodash_1 = require("lodash");
const mongoose_1 = require("mongoose");
const mongoose_2 = require("@nestjs/mongoose");
const mongo_utils_1 = require("../../utils/mongo-utils");
const common_error_1 = require("../../error/common.error");
let ProductDAO = class ProductDAO {
    constructor(productModel) {
        this.productModel = productModel;
    }
    async upsertByPid(body, uid) {
        const { pid } = body;
        const session = await this.productModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.productModel
                .findOneAndUpdate({ pid }, Object.assign(Object.assign({}, body), { uid, updatedTime: new Date().toISOString() }), { new: true })
                .session(session)
                .exec();
        }, '', this.productModel);
        return records;
    }
    async updateByPid(body, uid) {
        const { pid } = body;
        const session = await this.productModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.productModel
                .findOneAndUpdate({ pid }, Object.assign(Object.assign({}, body), { uid, updatedTime: new Date().toISOString() }), { upsert: true, new: true })
                .session(session)
                .exec();
        }, '', this.productModel);
        return records;
    }
    async query(body) {
        const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
        if ((0, lodash_1.get)(filters, '_id')) {
            filters['_id'] = new mongoose_1.Types.ObjectId(filters['_id']);
        }
        const session = await this.productModel.startSession();
        const pipeline = [
            { $match: filters },
            {
                $project: {
                    pid: '$pid',
                    aid: '$aid',
                    uid: '$uid',
                    applicantID: '$applicantID',
                    insureds: '$insureds',
                    proposers: '$proposers',
                    plan: '$plan',
                    productName: '$productName',
                    createdTime: '$createdTime',
                    updatedTime: '$updatedTime',
                    onlineTime: '$onlineTime',
                    endTime: '$endTime',
                    thumbnail: '$thumbnail',
                },
            },
            {
                $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
            },
            {
                $skip: (page - 1) * pageSize,
            },
            {
                $limit: pageSize,
            },
        ];
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.productModel
                .aggregate(pipeline)
                .session(session)
                .exec();
        }, '', this.productModel);
        let total;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            total = await this.productModel.countDocuments().session(session);
        }, '', this.productModel);
        return { total, page, pageSize, records, filters };
    }
    async getByPid(pid) {
        let records;
        const session = await this.productModel.startSession();
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.productModel
                .findOne({ pid })
                .session(session)
                .exec();
        }, '', this.productModel);
        return records;
    }
    async deleteByPid(pid, uid) {
        let records;
        const session = await this.productModel.startSession();
        let porduct;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            porduct = await this.productModel
                .findOne({ pid })
                .session(session)
                .exec();
        }, '', this.productModel);
        const dbUid = (0, lodash_1.get)(porduct, 'uid');
        if (dbUid && dbUid !== uid) {
            throw new common_error_1.RegistrationError('Delete without permission');
        }
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.productModel
                .deleteOne({ pid })
                .session(session)
                .exec();
        }, '', this.productModel);
        return records;
    }
};
ProductDAO = __decorate([
    __param(0, (0, mongoose_2.InjectModel)('Product')),
    __metadata("design:paramtypes", [mongoose_1.Model])
], ProductDAO);
exports.ProductDAO = ProductDAO;
//# sourceMappingURL=product-dao.js.map