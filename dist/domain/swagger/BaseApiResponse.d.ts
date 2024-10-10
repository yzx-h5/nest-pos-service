export declare class BaseApiResponse<T> {
    statusCode: number;
    message: string;
    data: T | null;
}
