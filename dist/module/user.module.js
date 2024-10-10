"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const user_controller_1 = require("../controller/user.controller");
const user_service_1 = require("../servise/user.service");
const user_schema_1 = require("../db/schema/user.schema");
const redis_service_1 = require("../servise/redis.service");
const ability_factory_1 = require("../casl/ability.factory");
const user_dao_1 = require("../db/service/user-dao");
let UserModule = class UserModule {
};
UserModule = __decorate([
    (0, common_1.Module)({
        imports: [mongoose_1.MongooseModule.forFeature([{ name: 'User', schema: user_schema_1.UserSchema }])],
        controllers: [user_controller_1.UserController],
        providers: [user_service_1.UserService, redis_service_1.RedisService, ability_factory_1.CaslAbilityFactory, user_dao_1.UserDAO],
    })
], UserModule);
exports.UserModule = UserModule;
//# sourceMappingURL=user.module.js.map