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
  Param,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';

import { Action } from '@/domain';
import { UserRoleService } from '@/service/user-role.service';
import { 
  AssignUserRoleModel,
  RemoveUserRoleModel,
  GetUserRolesModel,
  AssignRolePermissionsModel,
  GetRoleUsersModel
} from '@/joi-validation/model/user-role';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  AssignUserRolesResponse,
  RemoveUserRolesResponse,
  GetUserRolesResponse,
  GetRoleUsersResponse,
  AssignRolePermissionsResponse,
  GetUserPermissionsResponse,
  GetAllPermissionsResponse,
} from '@/domain/user-role';

@ApiTags('用户角色权限管理')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('user-roles')
export class UserRoleController {
  constructor(
    private readonly userRoleService: UserRoleService
  ) {}

  @Post('assign')
  @ApiOperation({ summary: '为用户分配角色' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(AssignUserRoleModel.schema))
  assignUserRoles(@Body() body: AssignUserRoleModel, @Req() request: Request): Observable<IFmtResponse<AssignUserRolesResponse>> {
    const observable = from(this.userRoleService.assignUserRoles(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('remove')
  @ApiOperation({ summary: '移除用户的角色' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(RemoveUserRoleModel.schema))
  removeUserRoles(@Body() body: RemoveUserRoleModel, @Req() request: Request): Observable<IFmtResponse<RemoveUserRolesResponse>> {
    const observable = from(this.userRoleService.removeUserRoles(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('user-roles')
  @ApiOperation({ summary: '获取用户的所有角色和权限' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetUserRolesModel.schema))
  getUserRoles(@Body() body: GetUserRolesModel, @Req() request: Request): Observable<IFmtResponse<GetUserRolesResponse>> {
    const observable = from(this.userRoleService.getUserRoles(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('role-users')
  @ApiOperation({ summary: '获取角色下的所有用户' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetRoleUsersModel.schema))
  getRoleUsers(@Body() body: GetRoleUsersModel, @Req() request: Request): Observable<IFmtResponse<GetRoleUsersResponse>> {
    const observable = from(this.userRoleService.getRoleUsers(body, request));
    return throwControllerExceptions(observable);
  }

  @Put('role-permissions')
  @ApiOperation({ summary: '为角色分配权限' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(AssignRolePermissionsModel.schema))
  assignRolePermissions(@Body() body: AssignRolePermissionsModel, @Req() request: Request): Observable<IFmtResponse<AssignRolePermissionsResponse>> {
    const observable = from(this.userRoleService.assignRolePermissions(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('permissions/:userId')
  @ApiOperation({ summary: '获取用户的有效权限' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.USER_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getUserPermissions(@Param('userId') userId: string, @Req() request: Request): Observable<IFmtResponse<GetUserPermissionsResponse>> {
    const observable = from(this.userRoleService.getUserPermissions(userId, request));
    return throwControllerExceptions(observable);
  }

  @Get('all-permissions')
  @ApiOperation({ summary: '获取所有可用权限列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.ROLE_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getAllPermissions(@Req() request: Request): Observable<IFmtResponse<GetAllPermissionsResponse>> {
    const observable = from(this.userRoleService.getAllPermissions(request));
    return throwControllerExceptions(observable);
  }
} 