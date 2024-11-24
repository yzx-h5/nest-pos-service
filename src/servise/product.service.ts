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
      const result = await this.productDAO.upsertByPid({...body, uid});
      await this.collectDAO.create(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async collect (body: CollectModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.collectDAO.addUidByID({...body, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async cancelCollect (body: CollectModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.collectDAO.deleteUidByPid({...body, uid});
      if (result) {
        return result;
      }
      throw new RegistrationError('No products found');
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async delete (body: DeleteByPidModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.productDAO.verifyIdentity({...body, uid, role});

      const { pid } = body;
      await this.collectDAO.deleteByPid(pid);
      const result = await this.productDAO.delete(pid);
      if(result.thumbnail) {
        await this.fileDAO.deleteByDocId(result.thumbnail);
      }
      if (result) {
        return true;
      }
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }
  
  async findOne (body: GetByPidModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.getByPid({...body, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async query (body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.query({...body, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async update (body: ProductModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.productDAO.verifyIdentity({...body, uid, role});
      
      const result = await this.productDAO.updateByPid(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }


  async queryCollected (body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.getCollectedProductsByUid({...body, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }
}
