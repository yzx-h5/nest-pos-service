import { StatusCode, IFmtResponse } from '@/domain';

export const respnseMessageMap = new Map<StatusCode, string>([
  [StatusCode.Success, 'Success'],
  [StatusCode.RequestParamsError, 'Request parameter error'],
  [StatusCode.InternalServerError, 'Service anomaly'],
  [StatusCode.TimeoutError, 'Service timeout'],
  [StatusCode.RegistrationError, 'Failure of an operation'],
]);

// Re-export for backward compatibility
export { StatusCode, IFmtResponse };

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
