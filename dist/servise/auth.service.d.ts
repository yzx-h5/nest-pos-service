import { JwtAuthService } from './jwt.auth.service';
import { RedisService } from './redis.service';
import { EmailManager } from '@/manager/email-manager';
import { UserDAO } from '@/db/service/user-dao';
import { LoginModel } from '@/joi-validation/model/login';
import { EmailModel } from '@/joi-validation/model/send-email';
import { RegisterModel } from '@/joi-validation/model/register';
import { EmailLoginModel } from '@/joi-validation/model/email-login';
import { UserModel } from '@/joi-validation/model/create-user';
import { RetrievePasswordModel } from '@/joi-validation/model/retrieve-password';
export declare class AuthService extends EmailManager {
    private readonly jwtAuthService;
    private readonly redisService;
    private readonly userDAO;
    constructor(jwtAuthService: JwtAuthService, redisService: RedisService, userDAO: UserDAO);
    sendEmail(body: EmailModel): Promise<any>;
    registerByEmail(body: RegisterModel): Promise<any>;
    register(body: RegisterModel, res: any): Promise<any>;
    emailLogin(body: EmailLoginModel, res: any): Promise<any>;
    retrievePassword(body: RetrievePasswordModel, res: any): Promise<any>;
    login(body: LoginModel, req: any, res: any): Promise<any>;
    logout(req: any, res: any): Promise<any>;
    checkExistingUser(res: any, field: any, value: any): Promise<any>;
    generateToken(param: UserModel): Promise<string>;
}
