"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSchema = void 0;
const mongoose_1 = require("mongoose");
const USER_NAME = 'User';
exports.UserSchema = new mongoose_1.Schema({
    username: {
        type: Number,
        unique: true,
    },
    email: {
        type: String,
        unique: true,
    },
    realName: {
        type: String,
    },
    mobile: {
        type: String,
    },
    password: {
        type: String,
    },
    avatar: {
        type: String,
    },
    shippingAddress: {
        street: String,
        city: String,
        country: String,
        zip: String,
    },
    role: {
        type: String,
        enum: ['user', 'admin', 'moderator', 'closed'],
        default: 'user',
    },
    uiSecItemList: {
        type: Array,
        default: ['PRODUCT>FINDALL'],
    },
    createdTime: {
        type: Date,
        default: Date.now,
    },
    updatedTime: {
        type: Date,
        default: Date.now,
    },
}, {
    collection: USER_NAME,
});
exports.default = (0, mongoose_1.model)(USER_NAME, exports.UserSchema);
//# sourceMappingURL=user.schema.js.map