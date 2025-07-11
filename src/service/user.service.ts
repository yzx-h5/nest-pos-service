import { get } from 'lodash';
import { Injectable } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { UserDAO } from '@/db/service/user-dao';
import { UserRoleDAO } from '@/db/service/user-role-dao';
import { CompetenceModel, QueryTableModel, UserModel, UserIdModel } from '@/joi-validation/model';

@Injectable()
export class UserService {
  constructor(
    private readonly userDAO: UserDAO,
    private readonly userRoleDAO: UserRoleDAO
  ) {}

  async addCompetence(body: any): Promise<any> {
    try {
      const dbData = await this.userDAO.findOneById(body);
      if (!dbData) {
        throw new RegistrationError('User not found');
      }
      const result = await this.userDAO.addUiSecItemListById(body);
      return result;
    } catch (error) {
      return error;
    }
  }

  async create(body: any): Promise<any> {
    try {
      const result = await this.userDAO.upsertByEmail(body);
      return result;
    } catch (error) {
      return error;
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
      return error;
    }
  }

  async deleteCompetence(body: CompetenceModel): Promise<any> {
    try {
      const dbData = await this.userDAO.findOneById(body);
      if (!dbData) {
        throw new RegistrationError('User not found');
      }
      const result = await this.userDAO.deleteUiSecItemListById(body);
      return result;
    } catch (error) {
      return error;
    }
  }

  async get(body: UserIdModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});

      const { id } = body;
      const result = await this.userDAO.getById(id);
      return result;
    } catch (error) {
      return error;
    }
  }

  async query(body: QueryTableModel): Promise<any> {
    try {
      // 首先查询用户基本信息
      const result = await this.userDAO.query(body);
      
      // 如果有用户数据，为每个用户添加角色信息
      if (result && result.records && Array.isArray(result.records)) {
        const usersWithRoles = await Promise.all(
          result.records.map(async (user) => {
            try {
              // 获取用户的角色信息
              const userRoles = await this.userRoleDAO.getUserRoles(user._id || user.id);
              // 只提取roleName和id字段
              const simplifiedRoles = userRoles?.map(role => ({
                roleName: role.roleId?.roleName || role.roleName,
                id: role.roleId?.id || role.id
              })) || [];
              return {
                ...user,
                roles: simplifiedRoles
              };
            } catch (roleError) {
              // 如果获取角色失败，返回用户信息但角色为空数组
              console.error(`获取用户 ${user._id || user.id} 的角色信息失败:`, roleError);
              return {
                ...user,
                roles: []
              };
            }
          })
        );
        
        return {
          ...result,
          records: usersWithRoles
        };
      }
      
      return result;
    } catch (error) {
      return error;
    }
  }

  async update(body: UserModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.userDAO.verifyIdentity({...body, uid, role});
      
      const result = await this.userDAO.updateById({...body, uid});
      return result;
    } catch (error) {
      return error;
    }
  }
}
