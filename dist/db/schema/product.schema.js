"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductSchema = void 0;
const mongoose_1 = require("mongoose");
const PRODUCT_NAME = 'Product';
exports.ProductSchema = new mongoose_1.Schema({
    pid: {
        type: String,
        unique: true,
        required: true,
    },
    aid: {
        type: String,
        sparse: true,
    },
    uid: {
        type: String,
        sparse: true,
    },
    thumbnail: {
        type: String,
    },
    applicantID: {
        type: String,
        required: true,
    },
    insureds: {
        type: [
            {},
        ],
        required: true,
    },
    proposers: {
        type: [
            {},
        ],
        required: true,
    },
    plan: {
        type: [
            {},
        ],
        required: true,
    },
    productName: {
        type: String,
        required: true,
    },
    createdTime: {
        type: Date,
        default: Date.now,
    },
    updatedTime: {
        type: Date,
        default: Date.now,
    },
    onlineTime: {
        type: Date,
    },
    endTime: {
        type: Date,
    },
}, {
    collection: PRODUCT_NAME,
});
exports.default = (0, mongoose_1.model)(PRODUCT_NAME, exports.ProductSchema);
//# sourceMappingURL=product.schema.js.map