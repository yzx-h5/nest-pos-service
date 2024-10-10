import { Observable } from 'rxjs';
import { Request } from 'express';
import { ProductService } from '@/servise/product.service';
import { QueryTableModel, ProductModel, DeleteByPidModel, GetByPidModel } from '@/joi-validation/model';
export declare class PorductController {
    private readonly productService;
    constructor(productService: ProductService);
    getUserAll(body: QueryTableModel): Observable<any>;
    getById(body: GetByPidModel): Observable<any>;
    create(body: ProductModel, request: Request): Observable<any>;
    update(body: ProductModel, request: Request): Observable<any>;
    deleteOneById(body: DeleteByPidModel, request: Request): Observable<any>;
}
