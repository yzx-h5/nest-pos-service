import { from, Observable} from 'rxjs';
import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Post,
  Req,
  UseInterceptors,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags, ApiHeader, ApiCreatedResponse} from '@nestjs/swagger';

import { Action } from '@/domain';
import { throwControllerExceptions } from '@/utils/common';
import { UserService } from '@/servise/user.service';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import {  CompetenceModel, UserIdModel, QueryTableModel } from '@/joi-validation/model';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { UserModel } from '@/joi-validation/model';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';

@ApiTags('操作user集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('addCompetence')
  @ApiOperation({ summary: '添加API权限' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_ADD_COMPETENCE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(CompetenceModel.schema))
  addCompetence(@Body() body: CompetenceModel): Promise<Observable<any>> {
    const observable = from(this.userService.addCompetence(body));
    return throwControllerExceptions(observable);
  }

  @Post('deleteCompetence')
  @ApiOperation({ summary: '删除API权限' })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_DELETE_COMPETENCE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(CompetenceModel.schema))
  deleteCompetence(@Body() body: CompetenceModel): Promise<Observable<any>> {
    const observable = from(this.userService.deleteCompetence(body));
    return throwControllerExceptions(observable);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除用户' })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UserIdModel.schema))
  delete(@Body() body: UserIdModel, @Req() request: Request) {
    const observable = from(this.userService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询用户' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  query(@Body() body: QueryTableModel): Promise<Observable<any>> {
    const observable = from(this.userService.query(body));
    return throwControllerExceptions(observable);
  }

  @Post('getById')
  @ApiOperation({ summary: '根据id查询用户' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UserIdModel.schema))
  get(@Body() body: UserIdModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.userService.get(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('update')
  @ApiOperation({ summary: '更新用户信息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UserModel.schema))
  update(@Body() body: UserModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.userService.update(body, request));
    return throwControllerExceptions(observable);
  }
}
