import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { LoginModel, EmailModel, RegisterModel, EmailLoginModel, RetrievePasswordModel } from '@/joi-validation/model';
import { AuthService } from '@/servise/auth.service';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    sendEmail(body: EmailModel): Observable<any>;
    register(body: RegisterModel, res: Response): Observable<any>;
    emailLogin(body: EmailLoginModel, res: Response): Observable<any>;
    create(body: LoginModel, req: Request, res: Response): Promise<Observable<any>>;
    retrievePassword(body: RetrievePasswordModel, res: Response): Observable<any>;
    logout(req: Request, res: Response): Promise<Observable<any>>;
}
