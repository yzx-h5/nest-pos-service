import { Injectable, Logger } from '@nestjs/common';
import { get } from 'lodash';
import { Request } from 'express';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import { MenuItemModel } from '@/db/schema/menu-item.schema';

@Injectable()
export class MenuItemService {
  private readonly logger = new Logger(MenuItemService.name);

  constructor(
    private readonly menuItemDAO: MenuItemDAO,
  ) {}

  async create(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log(`创建菜单项: ${JSON.stringify(data)}`);
      
      const menuItem = await this.menuItemDAO.create(data, userId);
      
      this.logger.log(`菜单项创建成功: ${menuItem.id}`);
      
      return {
        success: true,
        message: '菜单项创建成功',
        data: menuItem,
      };
    } catch (error) {
      this.logger.error(`创建菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async findOne(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id } = data;
      
      this.logger.log(`查询菜单项: ${id}`);
      
      const menuItem = await this.menuItemDAO.findById(id);
      
      if (!menuItem) {
        return {
          success: false,
          message: '菜单项不存在',
          data: null,
        };
      }
      
      this.logger.log(`菜单项查询成功: ${id}`);
      
      return {
        success: true,
        message: '菜单项查询成功',
        data: menuItem,
      };
    } catch (error) {
      this.logger.error(`查询菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async findAll(request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log('查询所有菜单项');
      
      const menuItems = await this.menuItemDAO.findAll(userId);
      
      this.logger.log(`查询到 ${menuItems.length} 个菜单项`);
      
      return {
        success: true,
        message: '菜单项查询成功',
        data: menuItems,
      };
    } catch (error) {
      this.logger.error(`查询所有菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async query(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log(`分页查询菜单项: ${JSON.stringify(data)}`);
      
      const result = await this.menuItemDAO.query(data, userId);
      
      this.logger.log(`查询到 ${result.items.length} 个菜单项，总数: ${result.total}`);
      
      return {
        success: true,
        message: '菜单项查询成功',
        data: result,
      };
    } catch (error) {
      this.logger.error(`分页查询菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async update(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id, ...updateData } = data;
      
      this.logger.log(`更新菜单项: ${id}`);
      
      const menuItem = await this.menuItemDAO.update(id, updateData, userId);
      
      if (!menuItem) {
        return {
          success: false,
          message: '菜单项不存在或无权限修改',
          data: null,
        };
      }
      
      this.logger.log(`菜单项更新成功: ${id}`);
      
      return {
        success: true,
        message: '菜单项更新成功',
        data: menuItem,
      };
    } catch (error) {
      this.logger.error(`更新菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async delete(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id } = data;
      
      this.logger.log(`删除菜单项: ${id}`);
      
      const result = await this.menuItemDAO.delete(id, userId);
      
      if (!result) {
        return {
          success: false,
          message: '菜单项不存在或无权限删除',
          data: null,
        };
      }
      
      this.logger.log(`菜单项删除成功: ${id}`);
      
      return {
        success: true,
        message: '菜单项删除成功',
        data: { id },
      };
    } catch (error) {
      this.logger.error(`删除菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async batchDelete(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { ids } = data;
      
      this.logger.log(`批量删除菜单项: ${ids.join(', ')}`);
      
      const deletedCount = await this.menuItemDAO.batchDelete(ids, userId);
      
      this.logger.log(`批量删除成功，删除了 ${deletedCount} 个菜单项`);
      
      return {
        success: true,
        message: `批量删除成功，删除了 ${deletedCount} 个菜单项`,
        data: { deletedCount, ids },
      };
    } catch (error) {
      this.logger.error(`批量删除菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async getMenuTree(request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log('获取菜单树结构');
      
      const menuTree = await this.menuItemDAO.findMenuTree(userId);
      
      this.logger.log(`获取到 ${menuTree.length} 个根菜单`);
      
      return {
        success: true,
        message: '菜单树获取成功',
        data: menuTree,
      };
    } catch (error) {
      this.logger.error(`获取菜单树失败: ${error.message}`);
      throw error;
    }
  }

  async updateOrder(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id, order } = data;
      
      this.logger.log(`更新菜单项排序: ${id}, order: ${order}`);
      
      const menuItem = await this.menuItemDAO.updateOrder(id, order, userId);
      
      if (!menuItem) {
        return {
          success: false,
          message: '菜单项不存在或无权限修改',
          data: null,
        };
      }
      
      this.logger.log(`菜单项排序更新成功: ${id}`);
      
      return {
        success: true,
        message: '菜单项排序更新成功',
        data: menuItem,
      };
    } catch (error) {
      this.logger.error(`更新菜单项排序失败: ${error.message}`);
      throw error;
    }
  }

  async toggleActive(data: any, request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id } = data;
      
      this.logger.log(`切换菜单项状态: ${id}`);
      
      const menuItem = await this.menuItemDAO.toggleActive(id, userId);
      
      if (!menuItem) {
        return {
          success: false,
          message: '菜单项不存在或无权限修改',
          data: null,
        };
      }
      
      this.logger.log(`菜单项状态切换成功: ${id}, isActive: ${menuItem.isActive}`);
      
      return {
        success: true,
        message: '菜单项状态切换成功',
        data: menuItem,
      };
    } catch (error) {
      this.logger.error(`切换菜单项状态失败: ${error.message}`);
      throw error;
    }
  }

  async getStats(request: Request): Promise<any> {
    try {
      const { _id: userId } = get(request, 'user');
      
      this.logger.log('获取菜单项统计信息');
      
      const [total, activeCount, level1Count, level2Count] = await Promise.all([
        this.menuItemDAO.count(userId),
        this.menuItemDAO.count(userId), // 需要增加isActive查询
        this.menuItemDAO.findByLevel(1, userId),
        this.menuItemDAO.findByLevel(2, userId),
      ]);
      
      const stats = {
        total,
        activeCount,
        level1Count: level1Count.length,
        level2Count: level2Count.length,
      };
      
      this.logger.log(`菜单项统计信息: ${JSON.stringify(stats)}`);
      
      return {
        success: true,
        message: '菜单项统计信息获取成功',
        data: stats,
      };
    } catch (error) {
      this.logger.error(`获取菜单项统计信息失败: ${error.message}`);
      throw error;
    }
  }
} 