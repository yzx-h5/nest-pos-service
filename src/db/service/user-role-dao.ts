import { Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { UserRoleModel } from '@/db/schema/user-role.schema';
import { RoleModel } from '@/db/schema/role.schema';

@Injectable()
export class UserRoleDAO {
  constructor(
    @InjectModel('UserRole') private readonly userRoleModel: Model<UserRoleModel>,
    @InjectModel('Role') private readonly roleModel: Model<RoleModel>
  ) {}

  // 生成下一个递增 ID
  private async generateNextId(): Promise<string> {
    try {
      const lastUserRole = await this.userRoleModel
        .findOne({}, { id: 1 })
        .sort({ id: -1 })
        .exec();

      if (!lastUserRole || !lastUserRole.id) {
        return 'ur_001';
      }

      // 提取数字部分并递增
      const lastIdNumber = parseInt(lastUserRole.id.replace('ur_', ''));
      const nextIdNumber = lastIdNumber + 1;
      return `ur_${nextIdNumber.toString().padStart(3, '0')}`;
    } catch (error) {
      // 如果出错，从 001 开始
      return 'ur_001';
    }
  }

  // 为用户分配角色
  async assignRolesToUser(userId: string, roleIds: string[], assignedBy?: string, expiryTime?: Date): Promise<UserRoleModel[]> {
    try {
      const results: UserRoleModel[] = [];
      
      for (const roleId of roleIds) {
        // 检查角色是否存在
        const role = await this.roleModel.findOne({ id: roleId, status: 'active' });
        if (!role) {
          throw new Error(`角色 ${roleId} 不存在或已被禁用`);
        }

        // 检查是否已经分配了该角色
        let existingUserRole;
        try {
          existingUserRole = await this.userRoleModel.findOne({ 
            userId: new Types.ObjectId(userId), 
            roleId 
          });
        } catch (e) {
          // 如果ObjectId转换失败，尝试字符串查询
          existingUserRole = await this.userRoleModel.findOne({ 
            userId: userId, 
            roleId 
          });
        }
        
        if (existingUserRole) {
          // 如果已存在，更新状态和过期时间
          existingUserRole.status = 'active';
          existingUserRole.expiryTime = expiryTime;
          existingUserRole.updateTime = new Date();
          const updated = await existingUserRole.save();
          results.push(updated);
        } else {
          // 创建新的用户角色关联
          let userIdToSave, assignedByToSave;
          
          // 处理userId
          try {
            userIdToSave = new Types.ObjectId(userId);
          } catch (e) {
            userIdToSave = userId;
          }
          
          // 处理assignedBy
          if (assignedBy) {
            try {
              assignedByToSave = new Types.ObjectId(assignedBy);
            } catch (e) {
              assignedByToSave = assignedBy;
            }
          }
          
          const newUserRole = new this.userRoleModel({
            id: await this.generateNextId(),
            userId: userIdToSave,
            roleId,
            assignedBy: assignedByToSave,
            expiryTime,
            status: 'active',
            assignedTime: new Date(),
            createdTime: new Date(),
            updateTime: new Date()
          });
          
          const saved = await newUserRole.save();
          results.push(saved);
        }
      }
      
      return results;
    } catch (error) {
      throw error;
    }
  }

  // 移除用户的角色
  async removeRolesFromUser(userId: string, roleIds: string[]): Promise<number> {
    try {
      // 尝试不同的userId格式
      let userIdCondition;
      try {
        userIdCondition = new Types.ObjectId(userId);
      } catch (e) {
        userIdCondition = userId;
      }
      
      const result = await this.userRoleModel.updateMany(
        { 
          userId: userIdCondition, 
          roleId: { $in: roleIds } 
        },
        { 
          $set: { 
            status: 'inactive',
            updateTime: new Date()
          }
        }
      );
      
      return result.modifiedCount;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的所有角色
  async getUserRoles(userId: string): Promise<any[]> {
    try {
      let queryConditions = [];
      
      // 条件1: 作为ObjectId查询
      if (Types.ObjectId.isValid(userId)) {
        queryConditions.push({ userId: new Types.ObjectId(userId) });
      }
      // 条件2: 作为字符串查询
      queryConditions.push({ userId: userId });
      
      // 条件3: 如果userId可能被存储为字符串的ObjectId
      queryConditions.push({ userId: userId.toString() });

      const baseQuery = {
        status: 'active',
        $or: [
          { expiryTime: { $exists: false } },
          { expiryTime: null },
          { expiryTime: { $gt: new Date() } }
        ]
      };

      let userRoles = [];
      
      // 直接尝试ObjectId查询（因为我们知道userId是有效的ObjectId）
      if (Types.ObjectId.isValid(userId)) {
        const objectIdQuery = { 
          userId: new Types.ObjectId(userId), 
          ...baseQuery 
        };
        userRoles = await this.userRoleModel
          .find(objectIdQuery)
          .populate('assignedBy', 'username email')
          .exec();
      }
      
      // 如果ObjectId查询没有结果，尝试字符串查询
      if (userRoles.length === 0) {
        
        for (const condition of queryConditions) {
          const query = { ...condition, ...baseQuery };
          const result = await this.userRoleModel
            .find(query)
            .populate('assignedBy', 'username email')
            .exec();
          if (result.length > 0) {
            userRoles = result;
            break;
          }
        }
      }

      // 如果还是找不到，打印所有相关数据进行调试
      if (userRoles.length === 0) {
        // 查看所有活跃的用户角色关联
        const allActiveUserRoles = await this.userRoleModel
          .find({ status: 'active' })
          .limit(10)
          .exec();
        
        // 检查是否有匹配的userId（不考虑其他条件）
        const userIdMatches = await this.userRoleModel
          .find({ 
            $or: [
              { userId: userId },
              { userId: userId.toString() }
            ]
          })
          .exec();
        
      }
      // 手动查询角色信息（因为roleId是String类型，不能直接populate）
      const roleIds = userRoles.map(ur => ur.roleId);
      const roles = await this.roleModel.find({ 
        id: { $in: roleIds },
        status: 'active' 
      }).exec();

      // 将角色信息添加到用户角色关联中
      const result = userRoles.map(userRole => {
        const role = roles.find(r => r.id === userRole.roleId);
        return {
          ...userRole.toObject(),
          roleId: role // 将角色ID替换为完整的角色对象
        };
      }).filter(ur => ur.roleId); // 过滤掉角色不存在的记录

      console.log(`✅ 用户 ${userId} 最终角色数据:`, result.length);
      return result;
    } catch (error) {
      console.error(`❌ 获取用户 ${userId} 角色失败:`, error);
      throw error;
    }
  }

  // 获取角色下的所有用户
  async getRoleUsers(roleId: string): Promise<any[]> {
    try {
      const roleUsers = await this.userRoleModel
        .find({ 
          roleId, 
          status: 'active',
          $or: [
            { expiryTime: { $exists: false } },
            { expiryTime: null },
            { expiryTime: { $gt: new Date() } }
          ]
        })
        .populate('userId', 'username email realName')
        .populate('assignedBy', 'username email')
        .exec();

      return roleUsers;
    } catch (error) {
      throw error;
    }
  }

  // 获取用户的所有角色（包括过期的）
  async getAllUserRoles(userId: string, includeExpired: boolean = true): Promise<any[]> {
    try {
      let userIdCondition;
      if (Types.ObjectId.isValid(userId)) {
        userIdCondition = new Types.ObjectId(userId);
      } else {
        userIdCondition = userId;
      }

      const baseQuery: any = {
        userId: userIdCondition,
        status: 'active'
      };

      // 如果不包含过期角色，添加过期时间过滤
      if (!includeExpired) {
        baseQuery.$or = [
          { expiryTime: { $exists: false } },
          { expiryTime: null },
          { expiryTime: { $gt: new Date() } }
        ];
      }

      const userRoles = await this.userRoleModel
        .find(baseQuery)
        .populate('assignedBy', 'username email')
        .exec();
      // 手动查询角色信息
      const roleIds = userRoles.map(ur => ur.roleId);
      const roles = await this.roleModel.find({ 
        id: { $in: roleIds },
        status: 'active' 
      }).exec();

      // 将角色信息添加到用户角色关联中
      const result = userRoles.map(userRole => {
        const role = roles.find(r => r.id === userRole.roleId);
        const isExpired = userRole.expiryTime && userRole.expiryTime <= new Date();
        return {
          ...userRole.toObject(),
          roleId: role,
          isExpired: isExpired
        };
      }).filter(ur => ur.roleId);

      return result;
    } catch (error) {
      console.error(`❌ 获取用户 ${userId} 所有角色失败:`, error);
      throw error;
    }
  }

  // 更新用户角色的过期时间
  async updateRoleExpiryTime(userId: string, roleId: string, newExpiryTime?: Date): Promise<boolean> {
    try {  
      let userIdCondition;
      if (Types.ObjectId.isValid(userId)) {
        userIdCondition = new Types.ObjectId(userId);
      } else {
        userIdCondition = userId;
      }

      const result = await this.userRoleModel.updateOne(
        { 
          userId: userIdCondition,
          roleId: roleId,
          status: 'active'
        },
        { 
          $set: { 
            expiryTime: newExpiryTime,
            updateTime: new Date()
          }
        }
      );

      console.log(`✅ 更新结果: ${result.modifiedCount} 条记录被修改`);
      return result.modifiedCount > 0;
    } catch (error) {
      console.error(`❌ 更新角色过期时间失败:`, error);
      throw error;
    }
  }

  // 批量更新用户所有角色的过期时间
  async updateAllUserRolesExpiryTime(userId: string, newExpiryTime?: Date): Promise<number> {
    try {
      let userIdCondition;
      if (Types.ObjectId.isValid(userId)) {
        userIdCondition = new Types.ObjectId(userId);
      } else {
        userIdCondition = userId;
      }

      const result = await this.userRoleModel.updateMany(
        { 
          userId: userIdCondition,
          status: 'active'
        },
        { 
          $set: { 
            expiryTime: newExpiryTime,
            updateTime: new Date()
          }
        }
      );

      console.log(`✅ 批量更新结果: ${result.modifiedCount} 条记录被修改`);
      return result.modifiedCount;
    } catch (error) {
      console.error(`❌ 批量更新角色过期时间失败:`, error);
      throw error;
    }
  }

  // 获取用户的有效权限（合并所有角色的权限）
  async getUserPermissions(userId: string): Promise<{
    apiPermissions: string[];
    routePermissions: string[];
    roles: string[];
  }> {
    try {
      const userRoles = await this.getUserRoles(userId);
      
      const apiPermissions = new Set<string>();
      const routePermissions = new Set<string>();
      const roles: string[] = [];

      userRoles.forEach((userRole, index) => {
        if (userRole.roleId) {
          roles.push(userRole.roleId.roleCode);
          
          // 合并API权限
          if (userRole.roleId.apiPermissions) {
            userRole.roleId.apiPermissions.forEach((perm: string) => {
              apiPermissions.add(perm);
            });
          }
          
          // 合并路由权限
          if (userRole.roleId.routePermissions) {
            userRole.roleId.routePermissions.forEach((route: string) => {
              routePermissions.add(route);
            });
          }
        }
      });

      const result = {
        apiPermissions: Array.from(apiPermissions),
        routePermissions: Array.from(routePermissions),
        roles
      };
      return result;
    } catch (error) {
      console.error(`❌ 获取用户 ${userId} 权限失败:`, error);
      throw error;
    }
  }

  // 检查用户是否有特定权限
  async checkUserPermission(userId: string, permission: string): Promise<boolean> {
    try {
      const userPermissions = await this.getUserPermissions(userId);
      return userPermissions.apiPermissions.includes(permission);
    } catch (error) {
      throw error;
    }
  }

  // 批量更新过期的角色状态
  async updateExpiredRoles(): Promise<number> {
    try {
      const result = await this.userRoleModel.updateMany(
        {
          status: 'active',
          expiryTime: { $exists: true, $lte: new Date() }
        },
        {
          $set: {
            status: 'expired',
            updateTime: new Date()
          }
        }
      );
      
      return result.modifiedCount;
    } catch (error) {
      throw error;
    }
  }

  // 删除用户的所有角色关联
  async removeAllUserRoles(userId: string): Promise<number> {
    try {
      // 尝试不同的userId格式
      let userIdCondition;
      try {
        userIdCondition = new Types.ObjectId(userId);
      } catch (e) {
        userIdCondition = userId;
      }
      
      const result = await this.userRoleModel.updateMany(
        { userId: userIdCondition },
        { 
          $set: { 
            status: 'inactive',
            updateTime: new Date()
          }
        }
      );
      
      return result.modifiedCount;
    } catch (error) {
      throw error;
    }
  }

  // 删除角色的所有用户关联
  async removeAllRoleUsers(roleId: string): Promise<number> {
    try {
      const result = await this.userRoleModel.updateMany(
        { roleId },
        { 
          $set: { 
            status: 'inactive',
            updateTime: new Date()
          }
        }
      );
      
      return result.modifiedCount;
    } catch (error) {
      throw error;
    }
  }

  // 临时快速修复方法 - 更新用户6843ecaf7a7dfd75dc054858的角色过期时间
  async quickFixUserRoles(userId: string = '6843ecaf7a7dfd75dc054858'): Promise<void> {
    try {
      console.log(`🔧 开始快速修复用户 ${userId} 的角色过期时间`);
      
      // 设置为2026年12月31日过期
      const newExpiryTime = new Date('2026-12-31T23:59:59.000Z');
      
      const result = await this.userRoleModel.updateMany(
        { 
          userId: new Types.ObjectId(userId),
          status: 'active'
        },
        { 
          $set: { 
            expiryTime: newExpiryTime,
            updateTime: new Date()
          }
        }
      );
      
      console.log(`✅ 快速修复完成: ${result.modifiedCount} 条记录被更新`);
      
      // 验证修复结果
      const updatedRoles = await this.userRoleModel.find({ 
        userId: new Types.ObjectId(userId),
        status: 'active'
      }).exec();
      
      console.log(`🔍 修复后的角色数据:`, updatedRoles.map(ur => ({
        id: ur.id,
        roleId: ur.roleId,
        status: ur.status,
        expiryTime: ur.expiryTime,
        isExpired: ur.expiryTime && ur.expiryTime <= new Date()
      })));
      
    } catch (error) {
      console.error(`❌ 快速修复失败:`, error);
      throw error;
    }
  }
} 