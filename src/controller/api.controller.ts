import { from, Observable } from 'rxjs';
import { Request } from 'express';
import { get } from 'lodash';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  Req,
  UseInterceptors,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';

import { Action } from '@/domain';
import { ApiService } from '@/service/api.service';
import { SeedService } from '@/service/seed.service';
import { 
  ApiModel, 
  ApiUpdateModel, 
  GetApiByIdModel, 
  DeleteApiModel, 
  BatchDeleteApiModel,
  QueryTableModel 
} from '@/joi-validation/model';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';

@ApiTags('操作 API 配置集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('apis')
export class ApiController {
  constructor(
    private readonly apiService: ApiService,
    private readonly seedService: SeedService
  ) {}

  @Post('create')
  @ApiOperation({ summary: '创建 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(ApiModel.schema))
  create(@Body() body: ApiModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.create(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  query(@Body() body: QueryTableModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.query(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('getById')
  @ApiOperation({ summary: '根据 ID 查询 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetApiByIdModel.schema))
  getById(@Body() body: GetApiByIdModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.findOne(body, request));
    return throwControllerExceptions(observable);
  }

  @Put('update')
  @ApiOperation({ summary: '更新 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(ApiUpdateModel.schema))
  update(@Body() body: ApiUpdateModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.update(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DeleteApiModel.schema))
  delete(@Body() body: DeleteApiModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('batchDelete')
  @ApiOperation({ summary: '批量删除 API 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(BatchDeleteApiModel.schema))
  batchDelete(@Body() body: BatchDeleteApiModel, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.batchDelete(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('findAll')
  @ApiOperation({ summary: '获取所有 API 配置（管理员）' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  findAll(@Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.apiService.findAll(request));
    return throwControllerExceptions(observable);
  }

  @Post('seed/actions')
  @ApiOperation({ summary: '批量创建权限配置（管理员）' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  seedActions(@Req() request: Request): Promise<Observable<any>> {
    const { _id: userId } = get(request, 'user');
    const observable = from(this.seedService.seedActionPermissions(userId));
    return throwControllerExceptions(observable);
  }

  @Post('seed/actions/system')
  @ApiOperation({ summary: '批量创建系统权限配置（管理员）' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.API_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  seedSystemActions(@Req() request: Request): Promise<Observable<any>> {
    // 系统配置不关联用户（uid 为 null）
    const observable = from(this.seedService.seedActionPermissions(null));
    return throwControllerExceptions(observable);
  }
} 