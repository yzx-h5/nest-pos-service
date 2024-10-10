import { Model } from 'mongoose';
import { DocumentModel } from '@/db/schema/file.schema';
export declare class FileDAO {
    private readonly fileModel;
    constructor(fileModel: Model<DocumentModel>);
    findOneAndUpdate(body: any): Promise<DocumentModel>;
    getByDocId(docId: string): Promise<DocumentModel>;
    deleteByDocId(docId: string): Promise<any>;
}
