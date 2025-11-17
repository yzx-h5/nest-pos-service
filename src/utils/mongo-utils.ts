import { forEach } from 'lodash';
import { Error as MongooseError } from 'mongoose';
const { CastError, ValidationError } = MongooseError;

import { UnknownError } from '@/error/common.error';
function convertConflictError({ errmsg }, model) {
  const entity = model.modelName;
  let value;
  let field;
  if (errmsg) {
    if (model && model.schema && model.schema.paths) {
      forEach(Object.keys(model.schema.paths), (key) => {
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
  return new UnknownError(`${entity} is already existed.`);
}

function convertMongoError(ex, model) {
  if (ex instanceof UnknownError) {
    throw ex;
  }
  if (ex.name === 'MongoError' && ex.code === 11000) {
    return convertConflictError(ex, model);
  }
  if (ex instanceof ValidationError) {
    const errors = [];
    forEach(ex.errors, (err) => {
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
          console.error(
            'Unhandled ValidationError: ',
          );
          break;
      }
    });
    return new UnknownError(ex.message);
  }
  if (ex instanceof CastError) {
    return new UnknownError(ex.message);
  }
  return new UnknownError(ex.message);
}

export async function execDAOCommand<T>(fn: () => Promise<T>, message: string, model: unknown): Promise<T> {
  try {
    const result = await fn();
    return result;
  } catch (ex) {
    throw convertMongoError(ex, model);
  }
}

module.exports = {
  execDAOCommand,
};
