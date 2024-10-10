import { File } from 'multer';
import { FileDAO } from '@/db/service/file-dao';
import { DocIdModel } from '@/joi-validation/model';
export declare class UploadService {
    private readonly fileDAO;
    constructor(fileDAO: FileDAO);
    uploadDocument(file: File): Promise<any>;
    getDocument(body: DocIdModel): Promise<any>;
    deleteOneById(body: DocIdModel): Promise<any>;
}
