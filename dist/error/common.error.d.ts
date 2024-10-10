export declare class CommonError implements Error {
    name: string;
    message: string;
    stack?: string;
    constructor(name: string, message: string, stack?: string);
}
export declare class RequestParamsError extends CommonError {
    constructor(message: string, statck?: string);
}
export declare class ApiTimeoutError extends CommonError {
    constructor(message?: string, statck?: string);
}
export declare class UnknownError extends CommonError {
    constructor(message?: string, statck?: string);
}
export declare class RegistrationError extends CommonError {
    constructor(message?: string, statck?: string);
}
