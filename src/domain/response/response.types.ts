export enum StatusCode {
  Success = 200,
  RequestParamsError = 401,
  InternalServerError = 500,
  TimeoutError = 504,
  RegistrationError = 400,
}

export interface IFmtResponse<T> {
  statusCode: StatusCode;
  message?: string;
  data?: T;
  errors?: string;
}

