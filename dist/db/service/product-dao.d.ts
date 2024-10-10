import { Model } from 'mongoose';
import { ProductModel } from '@/joi-validation/model';
export declare class ProductDAO {
    private readonly productModel;
    constructor(productModel: Model<ProductModel>);
    upsertByPid(body: any, uid: string): Promise<ProductModel>;
    updateByPid(body: any, uid: string): Promise<ProductModel>;
    query(body: any): Promise<{
        total: number;
        page: number;
        pageSize: number;
        records: ProductModel[];
        filters: object;
    }>;
    getByPid(pid: string): Promise<ProductModel>;
    deleteByPid(pid: string, uid: string): Promise<any>;
}
