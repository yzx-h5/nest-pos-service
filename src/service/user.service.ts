import { get, isEmpty, toString } from 'lodash';
import { Injectable } from '@nestjs/common';
import { Request } from 'express';

import { RegistrationError } from '@/error/common.error';
import { UserDAO } from '@/db/service/user-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { QueryTableModel, UserModel as JoiUserModel, UserIdModel } from '@/joi-validation/model';
import {
  CreateUserResponse,
  GetUserResponse,
  QueryUserResponse,
  UpdateUserResponse,
  DeleteUserResponse,
  CreateUserData,
  UserModel,
  UserWithRoles,
} from '@/domain/user';

@Injectable()
export class UserService {
  constructor(
    private readonly userDAO: UserDAO,
    private readonly userRoleDAO: UserRoleDAO
  ) {}

  async create(body: CreateUserData): Promise<CreateUserResponse> {
    try {
      const result = await this.userDAO.upsertByEmail(body);
      return { user: result };
    } catch (error) {
      return error;
    }
  }

  async delete(body: UserIdModel, request: Request): Promise<DeleteUserResponse> {
    try {
      const { _id: uid, role} = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      
      const { id } = body;
      const result = await this.userDAO.deleteById(id);
      if (result.deletedCount === 1) {
        return { success: true };
      }

      throw new RegistrationError('User not found');
    } catch (error) {
      return error;
    }
  }

  async get(body: UserIdModel, request: Request): Promise<GetUserResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      const { id } = body;
      const result = await this.userDAO.getById(id);
      return { user: result };
    } catch (error) {
      return error;
    }
  }

  async query(body: QueryTableModel): Promise<QueryUserResponse> {
    try {
      const result = await this.userDAO.query(body);
      if (result && result.records && !isEmpty(result.records)) {
        const usersWithRoles = await Promise.all(
          result.records.map(async (user) => {
            const plainUser = typeof (user as any).toObject === 'function'
              ? (user as any).toObject()
              : user;
            try {
              const userRoles = await this.userRoleDAO.getUserRoles(toString(user._id));
              const simplifiedRoles =
                userRoles?.map((role) => ({
                  roleName: get(role, 'roleId.roleName'),
                  id: get(role, 'roleId.id'),
                })) || [];

              return {
                ...plainUser,
                roles: simplifiedRoles,
              } as UserWithRoles;
            } catch (roleError) {
              console.error(`获取用户 ${toString(user._id)} 的角色信息失败:`, roleError);
              return {
                ...plainUser,
                roles: [],
              } as UserWithRoles;
            }
          }),
        );

        return {
          ...result,
          records: usersWithRoles,
          filters: result.filters as Record<string, unknown>,
        };
      }
      
      return {
        total: result?.total || 0,
        page: result?.page || 1,
        pageSize: result?.pageSize || 10,
        records: [],
        filters: (result?.filters || {}) as Record<string, unknown>
      };
    } catch (error) {
      return error;
    }
  }

  async update(body: JoiUserModel, request: Request): Promise<UpdateUserResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      
      const { uid: _, ...bodyWithoutUid } = body as any;
      const result = await this.userDAO.updateById({...bodyWithoutUid, _id: toString(uid)});
      return { user: result };
    } catch (error) {
      return error;
    }
  }
}
