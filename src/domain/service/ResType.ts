import { Response } from 'express';

export type ResType = {
  res: Response;
  statusCode: number;
  message: string;
};