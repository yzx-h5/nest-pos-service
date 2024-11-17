import { get } from 'lodash';
import { Injectable } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { UserDAO } from '@/db/service/user-dao';
import { CompetenceModel, QueryTableModel, UserModel, UserIdModel } from '@/joi-validation/model';

@Injectable()
export class UserService {
  constructor(
    private readonly userDAO: UserDAO
  ) {}

  async addCompetence(body: any): Promise<any> {
    try {
      const dbData = await this.userDAO.findOneByID(body);
      if (!dbData) {
        throw new RegistrationError('User not found');
      }
      const result = await this.userDAO.addUiSecItemListByID(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async create(body: any): Promise<any> {
    try {
      const result = await this.userDAO.upsertByEmail(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async delete(body: any, request: Request): Promise<any> {
    try {
      const { _id: uid, role} = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      
      const { id } = body;
      const result = await this.userDAO.deleteById(id);
      if (result.deletedCount === 1) {
        return true;
      }

      throw new RegistrationError('User not found');
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async deleteCompetence(body: CompetenceModel): Promise<any> {
    try {
      const dbData = await this.userDAO.findOneByID(body);
      if (!dbData) {
        throw new RegistrationError('User not found');
      }
      const result = await this.userDAO.deleteUiSecItemListById(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }

  async get(body: UserIdModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});

      const { id } = body;
      const result = await await this.userDAO.getById(id);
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
      const result = await await this.userDAO.query(body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async update(body: UserModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      
      const result = await this.userDAO.updateById({...body, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      } else {
        throw new Error(error.message);
      }
    }
  }
}
