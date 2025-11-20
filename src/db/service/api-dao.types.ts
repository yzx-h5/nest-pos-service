import { Types } from 'mongoose';

import { ApiModel } from '@/domain/api';

export type CreateApiParams = Partial<
  Omit<ApiModel, '_id' | 'createdTime' | 'updateTime'>
> & {
  id?: string;
  key: string;
  value: string;
  method: string;
  status?: string;
  uid?: Types.ObjectId | string;
};

export type UpdateApiParams = Partial<
  Omit<ApiModel, '_id' | 'id' | 'createdTime'>
>;

export interface QueryResult {
  total: number;
  page: number;
  pageSize: number;
  records: ApiModel[];
  filters: Record<string, unknown>;
}

