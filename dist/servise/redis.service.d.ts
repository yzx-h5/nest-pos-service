import { OnModuleInit } from '@nestjs/common';
export declare class RedisService implements OnModuleInit {
    private readonly client;
    constructor();
    onModuleInit(): void;
    setKeyWithExpiration(key: string, value: string, expiresIn: number): Promise<void>;
    set(key: string, value: string): Promise<"OK">;
    exists(key: string): Promise<boolean>;
    get(key: string): Promise<string>;
    del(key: string): Promise<number>;
    hset(hash: string, key: string, value: string): Promise<number>;
    hget(hash: string, key: string): Promise<string | null>;
    hdel(hash: string, key: string): Promise<number>;
}
