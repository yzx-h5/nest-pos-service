import { Request, Response } from 'express';
import { from , Observable} from 'rxjs';
import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  Req,
  UseInterceptors,
  UsePipes,
  UseGuards,
  Get
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';

import { EmailModel, EmailLoginModel, LoginModel, RegisterModel, RetrievePasswordModel } from '@/joi-validation/model';
import { AuthService } from '@/service/auth.service';
import { JwtAuthService } from '@/service/jwt.auth.service';
import { StatsService } from '@/service/stats.service';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { Policy } from '@/decorator/policy.decorator';
import { TokenAuthGuard } from '@/guard/token-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { StatsResponseType } from '@/domain/service/StatsResponseType';
import { IFmtResponse } from '@/domain/response/response.types';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { Action } from '@/domain/action';
import { AuthSuccessResponse, MessageResponse } from '@/domain/auth/auth-response.types';

@ApiTags('注册登录')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtAuthService: JwtAuthService,
    private readonly statsService: StatsService
  ) {}

  @Post('sendEmail')
  @ApiOperation({ summary: '发送邮箱验证码' })
  @ApiHeader({
    name: 'auth-token',
    description: 'jqeehdacckaojlopnb~~',
    required: true,
  })
  @UseGuards(TokenAuthGuard)
  @Policy('jqeehdacckaojlopnb~~')
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(EmailModel.schema))
  sendEmail(@Body() body: EmailModel): Observable<IFmtResponse<string>> {
    const observable = from(this.authService.sendEmail(body));
    return throwControllerExceptions(observable);
  }

  @Post('register')
  @ApiOperation({ summary: '邮箱注册' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(RegisterModel.schema))
  register(
    @Body() body: RegisterModel,
    @Res({ passthrough: true }) res: Response
  ): Observable<IFmtResponse<AuthSuccessResponse>> {
    const observable = from(this.authService.register(body, res));
    return throwControllerExceptions(observable);
  }

  @Post('login')
  @ApiOperation({ summary: '账号/邮箱登陆' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(LoginModel.schema))
  login(
    @Body() body: LoginModel,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Observable<IFmtResponse<AuthSuccessResponse>> {
    const observable = from(this.authService.login(body, req, res));
    return throwControllerExceptions(observable);
  }

  @Post('emailLogin')
  @ApiOperation({ summary: '邮箱验证码登陆' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(EmailLoginModel.schema))
  emailLogin(
    @Body() body: EmailLoginModel, 
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Observable<IFmtResponse<AuthSuccessResponse>> {
    const observable = from(this.authService.emailLogin(body, req, res));
    return throwControllerExceptions(observable);
  }

  @Post('retrievePassword')
  @ApiOperation({ summary: '修改密码' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(RetrievePasswordModel.schema))
  retrievePassword(
    @Body() body: RetrievePasswordModel,
  ): Observable<IFmtResponse<MessageResponse>> {
    const observable = from(this.authService.retrievePassword(body));
    return throwControllerExceptions(observable);
  }

  @Post('logout')
  @ApiHeader({
    name: 'Authorization-Swagger',
    description: 'Access token',
    required: true,
  })
  @ApiOperation({ summary: '退出登陆' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(LoginModel.schema))
  logout(@Req() req: Request): Observable<IFmtResponse<void>> {
    const observable = from(this.authService.logout(req));
    return throwControllerExceptions(observable);
  }

  @Post('checkToken')
  @ApiHeader({
    name: 'Authorization-Swagger',
    description: 'Access token',
    required: true,
  })
  @ApiOperation({ summary: '检查Token有效性' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(LoginModel.schema))
  checkToken(@Req() req: Request, @Res() res: Response): Observable<IFmtResponse<void>> {
    const observable = from(this.jwtAuthService.checkToken(req, res));
    return throwControllerExceptions(observable);
  }

  @Get('stats')
  @ApiHeader({
    name: 'Authorization-Swagger',
    description: 'Access token',
    required: true,
  })
  @ApiOperation({ summary: '获取系统统计信息' })
  @ApiCreatedResponse({ type: StatsResponseType })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getStats(@Req() request: Request): Observable<IFmtResponse<StatsResponseType>> {
    const observable = from(this.statsService.getStats());
    return throwControllerExceptions(observable);
  }

  @Get('fix-roles')
  @ApiHeader({
    name: 'Authorization-Swagger',
    description: 'Access token',
    required: true,
  })
  @ApiOperation({ summary: '修复角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  fixRoleConfiguration(@Req() request: Request): Observable<IFmtResponse<{ message: string }>> {
    const observable = from(this.authService.fixRoleConfiguration().then(() => ({ message: '角色配置修复完成' })));
    return throwControllerExceptions(observable);
  }
}
