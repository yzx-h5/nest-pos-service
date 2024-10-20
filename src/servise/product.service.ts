import { get } from 'lodash';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { RegistrationError } from '@/error/common.error';
import { ProductModel, GetByPidModel, QueryTableModel, DeleteByPidModel }from '@/joi-validation/model';
import { ProductDAO } from '@/db/service/product-dao';

@Injectable()
export class ProductService {
  constructor(private readonly productDAO: ProductDAO) {}

  async findOne(body: GetByPidModel): Promise<any> {
    try {
      const { pid } = body;
      const result = await this.productDAO.getByPid(pid);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async query(body: QueryTableModel): Promise<any> {
    try {
      const result = await this.productDAO.query(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async create(body: ProductModel, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.productDAO.upsertByPid(body, uid);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async update(body: ProductModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role} = get(request, 'user');
      await this.productDAO.verifyIdentity(body, uid, role);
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

  async delete(body: DeleteByPidModel, request: Request): Promise<any> {
    try {
      const { pid } = body;
      const { _id: uid, role} = get(request, 'user');
      await this.productDAO.verifyIdentity(body, uid, role);
      const result = await this.productDAO.delete(pid);
      if (result.deletedCount === 1) {
        return true;
      }
      throw new RegistrationError('No products found');
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }
}
