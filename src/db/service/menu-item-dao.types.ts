import { Types } from 'mongoose';

import { MenuItemModel, MenuTreeItem } from '@/domain/menu';

export interface MenuTreeItemWithId extends MenuTreeItem {
  _id?: Types.ObjectId;
  createdTime?: Date;
  updateTime?: Date;
  subItems?: MenuTreeItemWithId[];
}

export type MenuItemWithId = MenuItemModel & { _id: Types.ObjectId };

