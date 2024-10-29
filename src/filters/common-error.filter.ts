import { Response } from 'express';
import {   ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';

import { CommonError } from '@/error/common.error';
import { FmtResponse, StatusCode } from '@/utils/fmt-response';

/**
 * 通用异常过滤器
 */
@Catch(CommonError)
export class CommonErrorFilter implements ExceptionFilter {
  catch(error: CommonError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    let statusCode;
    switch (error.name) {
      case 'ApiTimeoutError':
        statusCode = StatusCode.TimeoutError;
        break;
      case 'RequestParamsError':
        statusCode = StatusCode.RequestParamsError;
        break;
      case 'RegistrationError':
        statusCode = StatusCode.RegistrationError;
        break;
      default:
        statusCode = StatusCode.InternalServerError;
        break;
    }
    response.status(200).json(
      FmtResponse.build({
        statusCode,
        message: error.message,
      }),
    );
  }
}
