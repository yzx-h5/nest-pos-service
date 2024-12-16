export enum StatusCode {
  Success = 200,
  RequestParamsError = 401,
  InternalServerError = 500,
  TimeoutError = 504,
  RegistrationError = 400,
}

export const respnseMessageMap = new Map<StatusCode, string>([
  [StatusCode.Success, 'Success'],
  [StatusCode.RequestParamsError, 'Request parameter error'],
  [StatusCode.InternalServerError, 'Service anomaly'],
  [StatusCode.TimeoutError, 'Service timeout'],
  [StatusCode.RegistrationError, 'Failure of an operation'],
]);

export interface IFmtResponse<T> {
  statusCode: StatusCode;
  message?: string;
  data?: T;
  errors?: string;
}

export class FmtResponse<T> {
  static success<T>(data: T) {
    const statusCode = StatusCode.Success;
    return FmtResponse.build<T>({ statusCode, data });
  }

  static build<T>(params: IFmtResponse<T>): IFmtResponse<T> {
    const {
      statusCode,
      message = respnseMessageMap.get(statusCode) ?? '',
      data = null,
      errors,
    } = params;
    return {
      statusCode,
      message,
      data,
      errors,
    };
  }
}
