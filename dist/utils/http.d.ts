declare const get: <T>(baseURL: string, url: string, params?: any, headers?: any) => Promise<T>;
declare const post: <T>(baseURL: string, url: string, data?: any, headers?: any) => Promise<T>;
export { get, post };
