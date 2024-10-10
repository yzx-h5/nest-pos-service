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
exports.UserDAO = void 0;
const lodash_1 = require("lodash");
const mongoose_1 = require("mongoose");
const mongoose_2 = require("@nestjs/mongoose");
const mongo_utils_1 = require("../../utils/mongo-utils");
let UserDAO = class UserDAO {
    constructor(userModel) {
        this.userModel = userModel;
    }
    async create(body) {
        const { email, username, password } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = new this.userModel({
                email,
                username,
                password,
            });
            await records.save({ session });
        }, '', this.userModel);
        return records.save();
    }
    async getById(id) {
        let records;
        const session = await this.userModel.startSession();
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel.findById(id).session(session).exec();
        }, '', this.userModel);
        return records;
    }
    async getByAggregate(body) {
        const { username, email } = body;
        const session = await this.userModel.startSession();
        let records;
        const match = username ? { username } : { email };
        const pipeline = [
            {
                $project: {
                    _id: '$_id',
                    email: '$email',
                    role: '$role',
                    username: '$username',
                    password: '$password',
                    uiSecItemList: '$uiSecItemList',
                    realName: '$realName',
                    avatar: '$avatar',
                    mobile: '$mobile',
                    shippingAddress: '$shippingAddress',
                    createdTime: '$createdTime',
                    updatedTime: '$updatedTime',
                },
            },
        ];
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .aggregate([{ $match: match }, ...pipeline])
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async getByUsername(body) {
        const { username } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOne({ username })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async getByEmail(body) {
        const { email } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOne({ email })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async findOneByID(body) {
        const { id } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOne({ _id: id })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async addUiSecItemListByID(body) {
        const { id, uiSecItemList } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOneAndUpdate({ _id: id }, { $addToSet: { uiSecItemList: { $each: uiSecItemList } } }, { new: true, session })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async deleteUiSecItemListByID(body) {
        const { id, uiSecItemList } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOneAndUpdate({ _id: id }, { $pull: { uiSecItemList: { $in: uiSecItemList } } }, { new: true, session })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async upsertByEmail(body) {
        const { username, email, avatar, password, role, uiSecItemList, realName } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .findOneAndUpdate({ email }, { $set: { username, avatar, password, role, uiSecItemList, realName } }, { new: true, upsert: true })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async updatePassByEmail(body) {
        const { email, password } = body;
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .updateOne({ email }, { $set: { password } })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
    async query(body) {
        const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
        if ((0, lodash_1.get)(filters, '_id')) {
            filters['_id'] = new mongoose_1.Types.ObjectId(filters['_id']);
        }
        const session = await this.userModel.startSession();
        let total;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            total = await this.userModel.countDocuments().session(session);
        }, '', this.userModel);
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .find({ $and: [filters] })
                .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
                .skip((page - 1) * pageSize)
                .limit(pageSize)
                .session(session)
                .exec();
        }, '', this.userModel);
        return { total, page, pageSize, records, filters };
    }
    async deleteById(id) {
        const session = await this.userModel.startSession();
        let records;
        await (0, mongo_utils_1.execDAOCommand)(async () => {
            records = await this.userModel
                .deleteOne({ _id: id })
                .session(session)
                .exec();
        }, '', this.userModel);
        return records;
    }
};
UserDAO = __decorate([
    __param(0, (0, mongoose_2.InjectModel)('User')),
    __metadata("design:paramtypes", [mongoose_1.Model])
], UserDAO);
exports.UserDAO = UserDAO;
//# sourceMappingURL=user-dao.js.map