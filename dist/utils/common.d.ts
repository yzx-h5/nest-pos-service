/// <reference types="node" />
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { UserInfoType } from '@/domain/service/UserInfoType';
import { ResType } from '@/domain/service/ResType';
import { UserModel } from '@/joi-validation/model/create-user';
export declare function generateUniqueAccount(): Promise<string>;
export declare function hashPassword(password: string): Promise<string>;
export declare function comparePasswords(inputPassword: string, hashedPassword: string): Promise<boolean>;
export declare function getJwtUserInfo(param: UserModel): Promise<UserInfoType>;
export declare function getJWT(req: Request): Promise<string>;
export declare function handleResponse(param: ResType): void;
export declare function throwControllerExceptions(observable: Observable<any>, type?: string, res?: Response): Observable<any>;
export declare function generatePhotoFileName(str: string): string;
export declare function decryptPassword(encryptedPassword: string): string;
export declare function checkCaptcha(redisCode: string, code: string | number): void;
export declare function processImage(buffer: Buffer, fileType: string, width?: number, quality?: number, format?: 'jpeg' | 'png' | 'webp'): Promise<Buffer>;
