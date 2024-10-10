export interface IConfiguration {
    host: number;
    port: number;
    swagger: boolean;
    apiTimeout: number;
    mongodbHost: string;
    mongodbDatabase: string;
    mongodbPort: number;
    mongodbUsername: string;
    mongodbPassword: string;
    emailAuthToken: string;
    emailServicePath: string;
    corsUrl: string;
    jwtKey: string;
    tokenTimeout: string;
    redisTimeout: number;
    codeTimeout: number;
    redisPrefix: string;
    redisHost: string;
    redisPort: number;
    redisPassword: string;
    initialPassword: string;
    secretKey: string;
    httpsKeepAlive: boolean;
}
