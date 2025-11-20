import { UserModel } from '@/joi-validation/model';

export interface AuthSuccessResponse {
  token: string;
  userInfo: UserModel;
}

export interface MessageResponse {
  message?: string;
}

