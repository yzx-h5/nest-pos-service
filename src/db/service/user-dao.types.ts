import { UserModel } from '@/domain/user';

export interface UpdateUserParams extends Partial<UserModel> {
  _id: string;
}

export interface GetByAggregateParams {
  username?: string;
  email?: string;
}

export interface GetByEmailParams {
  email: string;
}

export interface FindOneByIdParams {
  id: string;
}

export interface UpdatePassByEmailParams {
  email: string;
  password: string;
}

export interface UpdatePassByEmailResult {
  matchedCount: number;
  modifiedCount: number;
  acknowledged: boolean;
}

export interface DeleteResult {
  deletedCount: number;
  acknowledged: boolean;
}

export interface VerifyIdentityParams {
  uid: string;
  role?: string;
  id?: string;
  _id?: string;
}

export interface QueryResult {
  total: number;
  page: number;
  pageSize: number;
  records: UserModel[];
  filters: Record<string, unknown>;
}

