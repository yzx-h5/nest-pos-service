import { NextFunction, Request, Response } from 'express';
import { NestMiddleware } from '@nestjs/common';
export declare class Middleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction): void;
}
