export declare enum StatusCode {
    Success = 200,
    RequestParamsError = 401,
    InternalServerError = 500,
    TimeoutError = 504,
    RegistrationError = 404
}
export declare const respnseMessageMap: Map<StatusCode, string>;
export interface IFmtResponse<T> {
    statusCode: StatusCode;
    message?: string;
    data?: T;
    errors?: string;
}
export declare class FmtResponse<T> {
    static success<T>(data: T): IFmtResponse<T>;
    static build<T>(params: IFmtResponse<T>): IFmtResponse<T>;
}
