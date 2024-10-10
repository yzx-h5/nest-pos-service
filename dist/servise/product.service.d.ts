import { Request } from 'express';
import { ProductModel, GetByPidModel, QueryTableModel, DeleteByPidModel } from '@/joi-validation/model';
import { ProductDAO } from '@/db/service/product-dao';
export declare class ProductService {
    private readonly productDAO;
    constructor(productDAO: ProductDAO);
    findOne(body: GetByPidModel): Promise<any>;
    query(body: QueryTableModel): Promise<any>;
    create(body: ProductModel, request: Request): Promise<any>;
    update(body: ProductModel, request: Request): Promise<any>;
    deleteOneById(body: DeleteByPidModel, request: Request): Promise<any>;
}
