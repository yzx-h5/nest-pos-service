import { get } from 'lodash';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { CollectModel, DeleteByPidModel, GetByPidModel, ProductModel, QueryTableModel } from '@/joi-validation/model';
import { ProductDAO } from '@/db/service/product-dao';
import { CollectDAO } from '@/db/service/collect-dao';
import { FileDAO } from '@/db/service/file-dao';

@Injectable()
export class ProductService {
  constructor(
    private readonly productDAO: ProductDAO,
    private readonly collectDAO: CollectDAO,
    private readonly fileDAO: FileDAO
  ) { }

  async create (body: ProductModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.upsertByPid({ dbData: { ...body, uid } });
      await this.collectDAO.create(body);
      return result;
    } catch (error) {
      return error;
    }
  }

  async collect (body: CollectModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.collectDAO.addUidByPid({ ...body, uid });
      return result;
    } catch (error) {
      return error;
    }
  }

  async cancelCollect (body: CollectModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.collectDAO.updateCollectionByUid({ ...body, uid });
      if (result) {
        return result;
      }
      throw new RegistrationError('No products found');
    } catch (error) {
      return error;
    }
  }

  async delete (body: DeleteByPidModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.productDAO.verifyIdentity({ ...body, uid, role });

      const { pid } = body;
      await this.collectDAO.deleteByPid(pid);
      const result = await this.productDAO.delete(pid);
      if (result.thumbnail) {
        await this.fileDAO.deleteByDocId(result.thumbnail);
      }
      if (result) {
        return true;
      }
    } catch (error) {
      return error;
    }
  }

  async findOne (body: GetByPidModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const result = await this.productDAO.getByPid({ ...body, uid, role });
      return result;
    } catch (error) {
      return error;
    }
  }

  async query (body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.query({ ...body, uid });
      return result;
    } catch (error) {
      return error;
    }
  }

  async update (body: ProductModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.productDAO.verifyIdentity({ ...body, uid, role });

      const result = await this.productDAO.updateByPid({ ...body, role });
      return result;
    } catch (error) {
      return error;
    }
  }


  async queryCollected (body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.getCollectedByUid({ ...body, uid });
      return result;
    } catch (error) {
      return error;
    }
  }

  async queryMyProducts(body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.getMyProducts({ ...body, uid });
      return result;
    } catch (error) {
      return error;
    }
  }

  async updateProductStatus(body: any, request: Request): Promise<any> {
    try {
      const { role } = get(request, 'user');
      
      // 只有管理员可以更新产品状态
      if (role !== 'admin') {
        throw new RegistrationError('Only administrators can update product status');
      }

      const result = await this.productDAO.updateProductStatus({ ...body, role });
      return result;
    } catch (error) {
      return error;
    }
  }

  async adminQueryAll(body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      
      // 只有管理员可以查询全部产品
      if (role !== 'admin') {
        throw new RegistrationError('Only administrators can query all products');
      }

      const result = await this.productDAO.adminQueryAll({ ...body, uid });
      return result;
    } catch (error) {
      return error;
    }
  }
}
