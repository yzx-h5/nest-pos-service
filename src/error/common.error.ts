/**
 * 通用异常类
 */
export class CommonError implements Error {
  name: string;
  message: string;
  stack?: string;

  constructor(name: string, message: string, stack?: string) {
    this.name = name;
    this.message = message;
    this.stack = stack;
  }
}

/**
 * 请求参数错误类
 */
export class RequestParamsError extends CommonError {
  constructor(message: string, statck?: string) {
    super('RequestParamsError', message, statck);
  }
}

/**
 * 请求超时错误类
 */
export class ApiTimeoutError extends CommonError {
  constructor(message?: string, statck?: string) {
    super('ApiTimeoutError', message, statck);
  }
}

/**
 * 未知异常错误类
 */
export class UnknownError extends CommonError {
  constructor(message?: string, statck?: string) {
    super('UnknownError', message, statck);
  }
}

/**
 * 逻辑异常错误类
 */
export class RegistrationError extends CommonError {
  constructor(message?: string, statck?: string) {
    super('RegistrationError', message, statck);
  }
}
