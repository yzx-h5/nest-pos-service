import { Observable } from 'rxjs';
import { UserService } from '@/servise/user.service';
import { UserIdModel, CompetenceModel, QueryTableModel } from '@/joi-validation/model';
import { UserModel } from '@/joi-validation/model/create-user';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    getUserAll(body: QueryTableModel): Observable<any>;
    getById(body: UserIdModel): Observable<any>;
    create(body: UserModel): Observable<any>;
    addCompetence(body: CompetenceModel): Observable<any>;
    deleteCompetence(body: CompetenceModel): Observable<any>;
    deleteOneById(body: UserIdModel): Observable<any>;
}
