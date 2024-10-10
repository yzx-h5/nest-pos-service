import { Observable } from 'rxjs';
import { Response } from 'express';
import { File } from 'multer';
import { UploadService } from '@/servise/upload.service';
import { DocIdModel } from '@/joi-validation/model';
export declare class UploadController {
    private readonly uploadService;
    constructor(uploadService: UploadService);
    uploadDocument(file: File): Observable<any>;
    getDocument(body: DocIdModel, res: Response): Observable<any>;
    deleteOneById(body: DocIdModel): Observable<any>;
}
