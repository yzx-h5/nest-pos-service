import { UserDAO } from '@/db/service/user-dao';
import { QueryTableModel } from '@/joi-validation/model/query-table';
export declare class UserService {
    private readonly userDAO;
    constructor(userDAO: UserDAO);
    query(body: QueryTableModel): Promise<any>;
    findOne(body: any): Promise<any>;
    deleteOneById(body: any): Promise<any>;
    create(body: any): Promise<any>;
    addCompetence(body: any): Promise<any>;
    deleteCompetence(body: any): Promise<any>;
}
