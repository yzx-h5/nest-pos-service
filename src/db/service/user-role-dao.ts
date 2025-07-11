import { Injectable, Logger } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { UserRoleModel } from '@/db/schema/user-role.schema';
import { RoleModel } from '@/db/schema/role.schema';

@Injectable()
export class UserRoleDAO {
  private readonly logger = new Logger(UserRoleDAO.name);

  constructor(
    @InjectModel('UserRole') private readonly userRoleModel: Model<UserRoleModel>,
    @InjectModel('Role') private readonly roleModel: Model<RoleModel>
  ) {}

  private async generateNextId(): Promise<string> {
    try {
      const lastUserRole = await this.userRoleModel
        .findOne({}, { id: 1 })
        .sort({ id: -1 })
        .exec();

      if (!lastUserRole || !lastUserRole.id) {
        return 'ur_001';
      }

      const lastIdNumber = parseInt(lastUserRole.id.replace('ur_', ''));
      const nextIdNumber = lastIdNumber + 1;
      return `ur_${nextIdNumber.toString().padStart(3, '0')}`;
    } catch (error) {
      return 'ur_001';
    }
  }

  async assignRolesToUser(userId: string, roleIds: string[], assignedBy?: string, expiryTime?: Date): Promise<UserRoleModel[]> {
    try {
      const results: UserRoleModel[] = [];
      
      for (const roleId of roleIds) {
        const role = await this.roleModel.findOne({ id: roleId, status: 'active' });
        if (!role) {
          throw new Error(`Role ${roleId} does not exist or is disabled`);
        }

        let existingUserRole;
        try {
          existingUserRole = await this.userRoleModel.findOne({ 
            userId: new Types.ObjectId(userId), 
            roleId 
          });
        } catch (e) {
          existingUserRole = await this.userRoleModel.findOne({ 
            userId: userId, 
            roleId 
          });
        }
        
        if (existingUserRole) {
          existingUserRole.status = 'active';
          existingUserRole.expiryTime = expiryTime;
          existingUserRole.updateTime = new Date();
          const updated = await existingUserRole.save();
          results.push(updated);
        } else {
          let userIdToSave, assignedByToSave;
          
          try {
            userIdToSave = new Types.ObjectId(userId);
          } catch (e) {
            userIdToSave = userId;
          }
          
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

  async removeRolesFromUser(userId: string, roleIds: string[]): Promise<number> {
    try {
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

  async getUserRoles(userId: string): Promise<any[]> {
    try {
      let queryConditions = [];
      
      if (Types.ObjectId.isValid(userId)) {
        queryConditions.push({ userId: new Types.ObjectId(userId) });
      }
      queryConditions.push({ userId: userId });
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

      if (userRoles.length === 0) {
        this.logger.warn(`User ${userId} has no active roles`);
        return [];
      }

      const roleIds = userRoles.map(ur => ur.roleId);
      const roles = await this.roleModel.find({ 
        id: { $in: roleIds },
        status: 'active' 
      }).exec();

      const result = userRoles.map(userRole => {
        const role = roles.find(r => r.id === userRole.roleId);
        return {
          ...userRole.toObject(),
          roleId: role
        };
      }).filter(ur => ur.roleId);

      this.logger.debug(`User ${userId} final role data count: ${result.length}`);
      return result;
    } catch (error) {
      this.logger.error(`Get user ${userId} roles failed:`, error);
      throw error;
    }
  }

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
      const roleIds = userRoles.map(ur => ur.roleId);
      const roles = await this.roleModel.find({ 
        id: { $in: roleIds },
        status: 'active' 
      }).exec();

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
      this.logger.error(`Get user ${userId} all roles failed:`, error);
      throw error;
    }
  }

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

      this.logger.debug(`Update result: ${result.modifiedCount} records modified`);
      return result.modifiedCount > 0;
    } catch (error) {
      this.logger.error(`Update role expiry time failed:`, error);
      throw error;
    }
  }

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

      this.logger.debug(`Batch update result: ${result.modifiedCount} records modified`);
      return result.modifiedCount;
    } catch (error) {
      this.logger.error(`Batch update role expiry time failed:`, error);
      throw error;
    }
  }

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
          
          if (userRole.roleId.apiPermissions) {
            userRole.roleId.apiPermissions.forEach((perm: string) => {
              apiPermissions.add(perm);
            });
          }
          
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
      this.logger.error(`Get user ${userId} permissions failed:`, error);
      throw error;
    }
  }

  async checkUserPermission(userId: string, permission: string): Promise<boolean> {
    try {
      const userPermissions = await this.getUserPermissions(userId);
      return userPermissions.apiPermissions.includes(permission);
    } catch (error) {
      throw error;
    }
  }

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

  async removeAllUserRoles(userId: string): Promise<number> {
    try {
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

  async quickFixUserRoles(userId: string = '6843ecaf7a7dfd75dc054858'): Promise<void> {
    try {
      this.logger.debug(`Starting quick fix for user ${userId} role expiry time`);
      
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
      
      this.logger.log(`Quick fix completed: ${result.modifiedCount} records updated`);
      
      const updatedRoles = await this.userRoleModel.find({ 
        userId: new Types.ObjectId(userId),
        status: 'active'
      }).exec();
      
      this.logger.debug(`Fixed role data:`, updatedRoles.map(ur => ({
        id: ur.id,
        roleId: ur.roleId,
        status: ur.status,
        expiryTime: ur.expiryTime,
        isExpired: ur.expiryTime && ur.expiryTime <= new Date()
      })));
      
    } catch (error) {
      this.logger.error(`Quick fix failed:`, error);
      throw error;
    }
  }
} 