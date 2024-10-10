import { OnModuleInit } from '@nestjs/common/interfaces';
import { Model } from 'mongoose';
export declare class ProductModule implements OnModuleInit {
    private readonly productModel;
    constructor(productModel: Model<any>);
    onModuleInit(): Promise<void>;
}
