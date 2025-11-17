import { Injectable, Logger } from '@nestjs/common';
import { get } from 'lodash';
import { Request } from 'express';
import { MenuItemDAO } from '@/db/service/menu-item-dao';
import {
  CreateMenuItemResponse,
  GetMenuItemResponse,
  UpdateMenuItemResponse,
  DeleteMenuItemResponse,
  BatchDeleteMenuItemResponse,
  QueryMenuItemResponse,
  FindAllMenuItemResponse,
  GetMenuTreeResponse,
  GetMenuItemStatsResponse,
} from '@/domain/menu';
import {
  MenuItemModel,
  MenuItemUpdateModel,
  GetMenuItemByIdModel,
  DeleteMenuItemModel,
  BatchDeleteMenuItemModel,
  UpdateMenuItemOrderModel,
} from '@/joi-validation/model/menu-item';
import { QueryTableModel } from '@/joi-validation/model/query-table';

@Injectable()
export class MenuItemService {
  private readonly logger = new Logger(MenuItemService.name);

  constructor(
    private readonly menuItemDAO: MenuItemDAO,
  ) {}

  async create(data: MenuItemModel, request: Request): Promise<CreateMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const menuItem = await this.menuItemDAO.create(data, userId);
      return menuItem;
    } catch (error) {
      this.logger.error(`创建菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async findOne(data: GetMenuItemByIdModel, request: Request): Promise<GetMenuItemResponse> {
    try {
      const { id } = data;
      
      this.logger.log(`查询菜单项: ${id}`);
      const menuItem = await this.menuItemDAO.findById(id);
      
      if (!menuItem) {
        throw new Error('菜单项不存在');
      }
      return menuItem;
    } catch (error) {
      this.logger.error(`查询菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async findAll(request: Request): Promise<FindAllMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      this.logger.log('查询所有菜单项');
      const menuItems = await this.menuItemDAO.findAll(userId);
      return menuItems;
    } catch (error) {
      this.logger.error(`查询所有菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async query(data: QueryTableModel, request: Request): Promise<QueryMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      this.logger.log(`分页查询菜单项: ${JSON.stringify(data)}`);
      const result = await this.menuItemDAO.query(data, userId);
      return result;
    } catch (error) {
      this.logger.error(`分页查询菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async update(data: MenuItemUpdateModel, request: Request): Promise<UpdateMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const { _id, ...updateData } = data;
      const menuItem = await this.menuItemDAO.update(_id, updateData, userId);
      
      if (!menuItem) {
        throw new Error('菜单项不存在或无权限修改');
      }
      return menuItem;
    } catch (error) {
      this.logger.error(`更新菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async delete(data: DeleteMenuItemModel, request: Request): Promise<DeleteMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id } = data;
      
      const result = await this.menuItemDAO.delete(id, userId);
      
      if (!result) {
        throw new Error('菜单项不存在或无权限删除');
      }
      return { id };
    } catch (error) {
      this.logger.error(`删除菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async batchDelete(data: BatchDeleteMenuItemModel, request: Request): Promise<BatchDeleteMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const { ids } = data;
      const deletedCount = await this.menuItemDAO.batchDelete(ids, userId);
      this.logger.log(`批量删除成功，删除了 ${deletedCount} 个菜单项`);
      return { deletedCount, ids };
    } catch (error) {
      this.logger.error(`批量删除菜单项失败: ${error.message}`);
      throw error;
    }
  }

  async getMenuTree(request: Request): Promise<GetMenuTreeResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const menuTree = await this.menuItemDAO.findMenuTree(userId);
      return menuTree;
    } catch (error) {
      this.logger.error(`获取菜单树失败: ${error.message}`);
      throw error;
    }
  }

  async updateOrder(data: UpdateMenuItemOrderModel, request: Request): Promise<UpdateMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id, order } = data;
      
      this.logger.log(`更新菜单项排序: ${id}, order: ${order}`);
      
      const menuItem = await this.menuItemDAO.updateOrder(id, order, userId);
      
      if (!menuItem) {
        throw new Error('菜单项不存在或无权限修改');
      }
      return menuItem;
    } catch (error) {
      this.logger.error(`更新菜单项排序失败: ${error.message}`);
      throw error;
    }
  }

  async toggleActive(data: GetMenuItemByIdModel, request: Request): Promise<UpdateMenuItemResponse> {
    try {
      const { _id: userId } = get(request, 'user');
      const { id } = data;
      
      this.logger.log(`切换菜单项状态: ${id}`);
      
      const menuItem = await this.menuItemDAO.toggleActive(id, userId);
      
      if (!menuItem) {
        throw new Error('菜单项不存在或无权限修改');
      }
      return menuItem;
    } catch (error) {
      this.logger.error(`切换菜单项状态失败: ${error.message}`);
      throw error;
    }
  }

  async getStats(request: Request): Promise<GetMenuItemStatsResponse> {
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
      return stats;
    } catch (error) {
      this.logger.error(`获取菜单项统计信息失败: ${error.message}`);
      throw error;
    }
  }
} 