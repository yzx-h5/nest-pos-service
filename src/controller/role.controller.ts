import { from, Observable } from 'rxjs';
import { Request } from 'express';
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
import { RoleService } from '@/service/role.service';
import { 
  RoleModel, 
  RoleUpdateModel, 
  GetRoleByIdModel, 
  DeleteRoleModel, 
  BatchDeleteRoleModel
} from '@/joi-validation/model/role';
import { QueryTableModel } from '@/joi-validation/model';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateRoleResponse,
  QueryRoleResponse,
  GetRoleResponse,
  UpdateRoleResponse,
  DeleteRoleResponse,
  BatchDeleteRoleResponse,
  GetAllActiveRolesResponse,
  GetRolePermissionsAndRouteTreeResponse,
  GetAllPermissionsAndRouteTreeResponse,
} from '@/domain/role';

@ApiTags('操作角色配置集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('roles')
export class RoleController {
  constructor(
    private readonly roleService: RoleService
  ) {}

  @Post('create')
  @ApiOperation({ summary: '创建角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(RoleModel.schema))
  create(@Body() body: RoleModel, @Req() request: Request): Observable<IFmtResponse<CreateRoleResponse>> {
    const observable = from(this.roleService.create(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  query(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryRoleResponse>> {
    const observable = from(this.roleService.query(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('getById')
  @ApiOperation({ summary: '根据ID获取角色详情' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetRoleByIdModel.schema))
  getById(@Body() body: GetRoleByIdModel, @Req() request: Request): Observable<IFmtResponse<GetRoleResponse>> {
    const observable = from(this.roleService.getById(body, request));
    return throwControllerExceptions(observable);
  }

  @Put('update')
  @ApiOperation({ summary: '更新角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(RoleUpdateModel.schema))
  update(@Body() body: RoleUpdateModel, @Req() request: Request): Observable<IFmtResponse<UpdateRoleResponse>> {
    const observable = from(this.roleService.updateById(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DeleteRoleModel.schema))
  delete(@Body() body: DeleteRoleModel, @Req() request: Request): Observable<IFmtResponse<DeleteRoleResponse>> {
    const observable = from(this.roleService.deleteById(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('batch-delete')
  @ApiOperation({ summary: '批量删除角色配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_BATCH_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(BatchDeleteRoleModel.schema))
  batchDelete(@Body() body: BatchDeleteRoleModel, @Req() request: Request): Observable<IFmtResponse<BatchDeleteRoleResponse>> {
    const observable = from(this.roleService.batchDelete(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('active')
  @ApiOperation({ summary: '获取所有活跃角色' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getAllActive(@Req() request: Request): Observable<IFmtResponse<GetAllActiveRolesResponse>> {
    const observable = from(this.roleService.getAllActive(request));
    return throwControllerExceptions(observable);
  }

  @Post('getPermissionsAndRouteTree')
  @ApiOperation({ summary: '根据角色ID获取API权限和路由树' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_GET_PERMISSIONS_AND_ROUTE_TREE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetRoleByIdModel.schema))
  getPermissionsAndRouteTree(@Body() body: GetRoleByIdModel, @Req() request: Request): Observable<IFmtResponse<GetRolePermissionsAndRouteTreeResponse>> {
    const observable = from(this.roleService.getRolePermissionsAndRouteTree(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('allPermissionsAndRouteTree')
  @ApiOperation({ summary: '获取所有API权限和完整路由树' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_GET_ALL_PERMISSIONS_AND_ROUTE_TREE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getAllPermissionsAndRouteTree(@Req() request: Request): Observable<IFmtResponse<GetAllPermissionsAndRouteTreeResponse>> {
    const observable = from(this.roleService.getAllPermissionsAndRouteTree(request));
    return throwControllerExceptions(observable);
  }
} 