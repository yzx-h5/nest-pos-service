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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const product_controller_1 = require("../controller/product.controller");
const product_service_1 = require("../servise/product.service");
const product_schema_1 = require("../db/schema/product.schema");
const redis_service_1 = require("../servise/redis.service");
const ability_factory_1 = require("../casl/ability.factory");
const product_dao_1 = require("../db/service/product-dao");
const mongoose_2 = require("mongoose");
let ProductModule = class ProductModule {
    constructor(productModel) {
        this.productModel = productModel;
    }
    async onModuleInit() {
        await this.productModel.ensureIndexes();
    }
};
ProductModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([{ name: 'Product', schema: product_schema_1.ProductSchema }]),
        ],
        controllers: [product_controller_1.PorductController],
        providers: [product_service_1.ProductService, redis_service_1.RedisService, ability_factory_1.CaslAbilityFactory, product_dao_1.ProductDAO],
    }),
    __param(0, (0, mongoose_1.InjectModel)('Product')),
    __metadata("design:paramtypes", [mongoose_2.Model])
], ProductModule);
exports.ProductModule = ProductModule;
//# sourceMappingURL=product.module.js.map