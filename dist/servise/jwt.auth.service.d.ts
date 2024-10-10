import { RedisService } from './redis.service';
export declare class JwtAuthService {
    private readonly redisService;
    private readonly redisPrefix;
    private readonly jwtService;
    constructor(redisService: RedisService);
    signPayload(payload: any): Promise<string>;
    updatePayload(key: string, jwtid: string, payload: any): Promise<string>;
    invalidateToken(token: string): Promise<number>;
}
