"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const mongoose_1 = require("@nestjs/mongoose");
const configuration_1 = require("./configuration");
const user_module_1 = require("./module/user.module");
const product_module_1 = require("./module/product.module");
const auth_module_1 = require("./module/auth.module");
const upload_module_1 = require("./module/upload.module");
const jwt_module_1 = require("./module/jwt.module");
const redis_module_1 = require("./module/redis.module");
const middleware_1 = require("./utils/middleware");
const casl_module_1 = require("./module/casl.module");
let AppModule = class AppModule {
    configure(consumer) {
        consumer.apply(middleware_1.Middleware).forRoutes('*');
    }
};
AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forRoot(`mongodb://${configuration_1.configuration.mongodbUsername}:${configuration_1.configuration.mongodbPassword}@${configuration_1.configuration.mongodbHost}:${configuration_1.configuration.mongodbPort}/${configuration_1.configuration.mongodbDatabase}?authSource=admin`),
            user_module_1.UserModule,
            product_module_1.ProductModule,
            auth_module_1.AuthModule,
            upload_module_1.UploadModule,
            jwt_module_1.JwtAuthModule,
            redis_module_1.RedisModule,
            casl_module_1.CaslModule,
        ],
        providers: [
            {
                provide: core_1.APP_PIPE,
                useClass: common_1.ValidationPipe,
            },
        ],
    })
], AppModule);
exports.AppModule = AppModule;
//# sourceMappingURL=app.module.js.map