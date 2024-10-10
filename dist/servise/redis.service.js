"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisService = void 0;
const ioredis_1 = require("ioredis");
const common_1 = require("@nestjs/common");
const configuration_1 = require("../configuration");
let RedisService = class RedisService {
    constructor() {
        this.client = new ioredis_1.default({
            host: configuration_1.configuration.redisHost,
            port: configuration_1.configuration.redisPort,
            password: configuration_1.configuration.redisPassword,
        });
    }
    onModuleInit() {
        this.client.on('connect', () => {
            console.log('Redis connected');
        });
        this.client.on('error', (err) => {
            console.error('Redis error', err);
        });
    }
    async setKeyWithExpiration(key, value, expiresIn) {
        await this.client.set(key, value);
        await this.client.expire(key, expiresIn);
    }
    async set(key, value) {
        const result = await this.client.set(key, value);
        return result;
    }
    async exists(key) {
        const result = await this.client.exists(key);
        return result === 1;
    }
    async get(key) {
        const result = await this.client.get(key);
        return result;
    }
    async del(key) {
        const result = await this.client.del(key);
        return result;
    }
    async hset(hash, key, value) {
        const result = await this.client.hset(hash, key, value);
        return result;
    }
    async hget(hash, key) {
        const result = await this.client.hget(hash, key);
        return result;
    }
    async hdel(hash, key) {
        const result = await this.client.hdel(hash, key);
        return result;
    }
};
RedisService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], RedisService);
exports.RedisService = RedisService;
//# sourceMappingURL=redis.service.js.map