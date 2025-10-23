import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { MenuItemModel } from '@/domain/menu';
import { buildRegexFilters } from '@/utils/common';

@Injectable()
export class MenuItemDAO {
  constructor(
    @InjectModel('MenuItem') private readonly menuItemModel: Model<MenuItemModel>,
  ) {}

  async create(data: any, userId: string): Promise<MenuItemModel> {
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

  async findAll(userId?: string): Promise<MenuItemModel[]> {
    const query = userId ? { uid: userId } : {};
    return await this.menuItemModel
      .find(query)
      .sort({ level: 1, order: 1 })
      .exec();
  }

  async findByParentId(parentId: string): Promise<MenuItemModel[]> {
    return await this.menuItemModel
      .find({ parentId })
      .sort({ order: 1 })
      .exec();
  }

  async query(data: any, userId?: string): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: MenuItemModel[];
    filters: object;
  }> {
    const { page = 1, pageSize = 10, sortBy = 'updateTime', sortOrder = 'desc', filters = {} } = data;
    const skip = (page - 1) * pageSize;

    const query: any = {};
    if (userId) query.uid = userId;

    // 使用 buildRegexFilters 处理 filters 参数，实现模糊查询
    const regexFilters = buildRegexFilters(filters);
    Object.assign(query, regexFilters);

    // 构建排序对象
    const sortOptions: any = {};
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

    return { total, page, pageSize, records, filters };
  }

  async update(_id: string, data: any, userId?: string): Promise<MenuItemModel | null> {
    const query: any = { _id };
    if (userId) query.uid = userId;

    const updateData = {
      ...data,
      updateTime: new Date(),
    };

    return await this.menuItemModel
      .findOneAndUpdate(query, updateData, { new: true })
      .exec();
  }

  async updateById(_id: string, data: any, userId?: string): Promise<MenuItemModel | null> {
    const query: any = { _id };
    if (userId) query.uid = userId;

    const updateData = {
      ...data,
      updateTime: new Date(),
    };

    return await this.menuItemModel
      .findOneAndUpdate(query, updateData, { new: true })
      .exec();
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    const query: any = { _id: id };
    if (userId) query.uid = userId;

    const result = await this.menuItemModel.deleteOne(query).exec();
    return result.deletedCount > 0;
  }

  async batchDelete(ids: string[], userId?: string): Promise<number> {
    const query: any = { _id: { $in: ids } };
    if (userId) query.uid = userId;

    const result = await this.menuItemModel.deleteMany(query).exec();
    return result.deletedCount;
  }

  async findMenuTree(userId?: string): Promise<any[]> {
    const query: any = { isActive: true };
    if (userId) query.uid = userId;

    const menuItems = await this.menuItemModel
      .find(query)
      .sort({ level: 1, order: 1 })
      .exec();

    return this.buildMenuTree(menuItems);
  }

  private buildMenuTree(menuItems: MenuItemModel[]): any[] {
    const menuMap = new Map();
    const rootMenus = [];

    // 先创建所有菜单项的映射
    menuItems.forEach(item => {
      menuMap.set(item.id, {
        _id: item._id,
        id: item.id,
        title: item.title,
        path: item.path,
        componentPath: item.componentPath,
        icon: item.icon,
        parentId: item.parentId,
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
      if (!item.parentId) {
        rootMenus.push(menuItem);
      } else {
        const parent = menuMap.get(item.parentId);
        if (parent) {
          parent.subItems.push(menuItem);
        }
      }
    });

    return rootMenus;
  }

  async count(userId?: string): Promise<number> {
    const query = userId ? { uid: userId } : {};
    return await this.menuItemModel.countDocuments(query).exec();
  }

  async findByLevel(level: number, userId?: string): Promise<MenuItemModel[]> {
    const query: any = { level };
    if (userId) query.uid = userId;

    return await this.menuItemModel
      .find(query)
      .sort({ order: 1 })
      .exec();
  }

  async updateOrder(id: string, order: number, userId?: string): Promise<MenuItemModel | null> {
    const query: any = { id };
    if (userId) query.uid = userId;

    return await this.menuItemModel
      .findOneAndUpdate(query, { order, updateTime: new Date() }, { new: true })
      .exec();
  }

  async toggleActive(id: string, userId?: string): Promise<MenuItemModel | null> {
    const query: any = { id };
    if (userId) query.uid = userId;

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