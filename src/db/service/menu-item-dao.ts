import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { MenuItemModel, MenuTreeItem, QueryMenuItemResponse } from '@/domain/menu';
import { buildRegexFilters } from '@/utils/common';
import { QueryTableModel } from '@/joi-validation/model/query-table';
import { MenuTreeItemWithId, MenuItemWithId } from './menu-item-dao.types';

@Injectable()
export class MenuItemDAO {
  constructor(
    @InjectModel('MenuItem') private readonly menuItemModel: Model<MenuItemModel>,
  ) {}

  async create(data: Partial<MenuItemModel>, userId?: string): Promise<MenuItemModel> {
    const menuItemData = {
      ...data,
      id: data.id || `menu_${uuidv4()}`,
      uid: userId,
      createdTime: new Date(),
      updateTime: new Date(),
    };

    const menuItem = new this.menuItemModel(menuItemData);
    return await menuItem.save();
  }

  async findById(id: string): Promise<MenuItemModel | null> {
    return await this.menuItemModel.findOne({ id }).exec();
  }

  async findAll(_userId?: string): Promise<MenuItemModel[]> {
    return await this.menuItemModel
      .find({})
      .sort({ level: 1, order: 1 })
      .exec();
  }

  async findByParentId(parentId: string): Promise<MenuItemModel[]> {
    return await this.menuItemModel
      .find({ parentId })
      .sort({ order: 1 })
      .exec();
  }

  async findByPath(path: string, _userId?: string): Promise<MenuItemModel | null> {
    return await this.menuItemModel.findOne({ path }).exec();
  }

  async query(data: QueryTableModel, _userId?: string): Promise<QueryMenuItemResponse> {
    const { page = 1, pageSize = 10, sortBy = 'updateTime', sortOrder = 'desc', filters = {} } = data;
    const skip = (page - 1) * pageSize;

    const query: FilterQuery<MenuItemModel> = {
      ...buildRegexFilters(filters),
    };

    // 构建排序对象
    const sortOptions: Record<string, 1 | -1> = {};
    if (sortBy) {
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    } else {
      // 默认排序
      sortOptions.level = 1;
      sortOptions.order = 1;
    }

    const [records, total] = await Promise.all([
      this.menuItemModel
        .find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.menuItemModel.countDocuments(query).exec(),
    ]);

    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }

  async update(_id: string, data: Partial<MenuItemModel>, _userId?: string): Promise<MenuItemModel | null> {
    return await this.menuItemModel
      .findOneAndUpdate(
        { _id },
        { ...data, updateTime: new Date() },
        { new: true },
      )
      .exec();
  }

  async updateById(_id: string, data: Partial<MenuItemModel>, _userId?: string): Promise<MenuItemModel | null> {
    return this.update(_id, data, _userId);
  }

  async delete(id: string, _userId?: string): Promise<boolean> {
    const result = await this.menuItemModel.deleteOne({ _id: id }).exec();
    return result.deletedCount > 0;
  }

  async batchDelete(ids: string[], _userId?: string): Promise<number> {
    const result = await this.menuItemModel.deleteMany({ _id: { $in: ids } }).exec();
    return result.deletedCount;
  }

  async findMenuTree(_userId?: string): Promise<MenuTreeItem[]> {
    const menuItems = await this.menuItemModel
      .find({ isActive: true })
      .sort({ level: 1, order: 1 })
      .exec();

    return this.buildMenuTree(menuItems);
  }

  private buildMenuTree(menuItems: MenuItemModel[]): MenuTreeItem[] {
    const menuMap = new Map<string, MenuTreeItemWithId>();
    const rootMenus: MenuTreeItemWithId[] = [];

    // 先创建所有菜单项的映射
    menuItems.forEach(item => {
      const itemWithId = item as MenuItemWithId;
      menuMap.set(item.id, {
        _id: itemWithId._id,
        id: item.id,
        title: item.title,
        path: item.path,
        componentPath: item.componentPath,
        icon: item.icon,
        parentId: item.parentId || null,
        level: item.level,
        order: item.order,
        isActive: item.isActive,
        createdTime: item.createdTime,
        updateTime: item.updateTime,
        subItems: [],
      });
    });

    // 构建树结构
    menuItems.forEach(item => {
      const menuItem = menuMap.get(item.id);
      if (!menuItem) return;
      
      if (!item.parentId) {
        rootMenus.push(menuItem);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          if (!parent.subItems) {
            parent.subItems = [];
          }
          parent.subItems.push(menuItem);
        }
      }
    });

    return rootMenus as MenuTreeItem[];
  }

  async count(_userId?: string): Promise<number> {
    return await this.menuItemModel.countDocuments({}).exec();
  }

  async findByLevel(level: number, _userId?: string): Promise<MenuItemModel[]> {
    return await this.menuItemModel
      .find({ level })
      .sort({ order: 1 })
      .exec();
  }

  async updateOrder(id: string, order: number, _userId?: string): Promise<MenuItemModel | null> {
    return await this.menuItemModel
      .findOneAndUpdate({ id }, { order, updateTime: new Date() }, { new: true })
      .exec();
  }

  async toggleActive(id: string, _userId?: string): Promise<MenuItemModel | null> {
    const query: Record<string, unknown> = { id };
    const menuItem = await this.menuItemModel.findOne(query).exec();
    if (!menuItem) return null;

    return await this.menuItemModel
      .findOneAndUpdate(
        query,
        { isActive: !menuItem.isActive, updateTime: new Date() },
        { new: true }
      )
      .exec();
  }
} 
