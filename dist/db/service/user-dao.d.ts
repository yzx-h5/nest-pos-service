import { Model } from 'mongoose';
import { UserModel } from '@/db/schema/user.schema';
export declare class UserDAO {
    private readonly userModel;
    constructor(userModel: Model<UserModel>);
    create(body: any): Promise<UserModel>;
    getById(id: string): Promise<UserModel>;
    getByAggregate(body: any): Promise<UserModel>;
    getByUsername(body: any): Promise<UserModel>;
    getByEmail(body: any): Promise<UserModel>;
    findOneByID(body: any): Promise<UserModel>;
    addUiSecItemListByID(body: any): Promise<UserModel>;
    deleteUiSecItemListByID(body: any): Promise<UserModel>;
    upsertByEmail(body: any): Promise<UserModel>;
    updatePassByEmail(body: any): Promise<any>;
    query(body: any): Promise<{
        total: number;
        page: number;
        pageSize: number;
        records: UserModel[];
        filters: object;
    }>;
    deleteById(id: string): Promise<any>;
}
