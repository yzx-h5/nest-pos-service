"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.execDAOCommand = void 0;
const lodash_1 = require("lodash");
const mongoose_1 = require("mongoose");
const { ValidationError, CastError } = mongoose_1.Error;
const common_error_1 = require("../error/common.error");
function convertConflictError({ errmsg }, model) {
    const entity = model.modelName;
    let value;
    let field;
    if (errmsg) {
        if (model && model.schema && model.schema.paths) {
            (0, lodash_1.forEach)(Object.keys(model.schema.paths), (key) => {
                if (errmsg.includes(`${key}_`)) {
                    field = key;
                    return false;
                }
                return true;
            });
        }
        if (!field) {
            const matches = errmsg.match(/(?<={\s:\s")[^}]+(?="\s})/g);
            if (matches) {
                [value] = matches;
            }
        }
    }
    return new common_error_1.UnknownError(`${entity} is already existed.`);
}
function convertMongoError(ex, model) {
    if (ex instanceof common_error_1.UnknownError) {
        throw ex;
    }
    if (ex.name === 'MongoError' && ex.code === 11000) {
        return convertConflictError(ex, model);
    }
    if (ex instanceof ValidationError) {
        const errors = [];
        (0, lodash_1.forEach)(ex.errors, (err) => {
            switch (err.kind) {
                case 'required':
                    errors.push({
                        code: 'MISSING_MANDATORY_FIELD',
                        message: err.message,
                        params: { field: err.path },
                    });
                    break;
                case 'maxlength':
                    errors.push({
                        code: '.VALUE_TOO_LONG',
                        message: err.message,
                        params: { field: err.path, max: err.properties.maxlength },
                    });
                    break;
                case 'minlength':
                    errors.push({
                        code: 'VALUE_TOO_SHORT',
                        message: err.message,
                        params: { field: err.path, min: err.properties.minlength },
                    });
                    break;
                case 'user defined':
                    errors.push({
                        code: 'VALIDATOR_ERROR',
                        message: err.message,
                        params: { field: err.path },
                    });
                    break;
                default:
                    console.error('Unhandled ValidationError: ');
                    break;
            }
        });
        return new common_error_1.UnknownError(ex.message);
    }
    if (ex instanceof CastError) {
        return new common_error_1.UnknownError(ex.message);
    }
    return new common_error_1.UnknownError(ex.message);
}
async function execDAOCommand(fn, message, model) {
    try {
        const result = await fn();
        return result;
    }
    catch (ex) {
        throw convertMongoError(ex, model);
    }
}
exports.execDAOCommand = execDAOCommand;
module.exports = {
    execDAOCommand,
};
//# sourceMappingURL=mongo-utils.js.map