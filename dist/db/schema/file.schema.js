"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentSchema = void 0;
const mongoose_1 = require("mongoose");
const DOCUMENT_NAME = 'Document';
exports.DocumentSchema = new mongoose_1.Schema({
    docId: {
        type: String,
        unique: true,
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        required: true,
    },
    size: {
        type: String,
    },
    data: {
        type: Buffer,
        required: true,
    },
    lastModified: {
        type: String,
    },
    arrayBuffer: {
        type: String,
    },
    webkitRelativePath: {
        type: String,
    },
    slice: {
        type: String,
    },
    stream: {
        type: String,
    },
    text: {
        type: String,
    },
    file: {
        type: String,
    },
    createdUser: {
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
}, {
    collection: DOCUMENT_NAME,
});
exports.default = (0, mongoose_1.model)(DOCUMENT_NAME, exports.DocumentSchema);
//# sourceMappingURL=file.schema.js.map