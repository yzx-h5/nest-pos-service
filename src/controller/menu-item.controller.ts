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
import { MenuItemService } from '@/service/menu-item.service';
import { MenuItemSeedService } from '@/service/menu-item-seed.service';
import { 
  MenuItemModel, 
  MenuItemUpdateModel, 
  GetMenuItemByIdModel, 
  DeleteMenuItemModel, 
  BatchDeleteMenuItemModel,
  UpdateMenuItemOrderModel,
} from '@/joi-validation/model/menu-item';
import { QueryTableModel } from '@/joi-validation/model/query-table';
import { ExternalMenuData } from '@/domain/menu';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateMenuItemResponse,
  GetMenuItemResponse,
  UpdateMenuItemResponse,
  DeleteMenuItemResponse,
  BatchDeleteMenuItemResponse,
  QueryMenuItemResponse,
  FindAllMenuItemResponse,
  GetMenuTreeResponse,
  GetMenuItemStatsResponse,
} from '@/domain/menu';

@ApiTags('菜单项管理')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('menu-items')
export class MenuItemController {
  constructor(
    private readonly menuItemService: MenuItemService,
    private readonly menuItemSeedService: MenuItemSeedService,
  ) {}

  @Post('create')
  @ApiOperation({ summary: '创建菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(MenuItemModel.schema))
  create(@Body() body: MenuItemModel, @Req() request: Request): Observable<IFmtResponse<CreateMenuItemResponse>> {
    const observable = from(this.menuItemService.create(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  query(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryMenuItemResponse>> {
    const observable = from(this.menuItemService.query(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('getById')
  @ApiOperation({ summary: '根据 ID 查询菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetMenuItemByIdModel.schema))
  getById(@Body() body: GetMenuItemByIdModel, @Req() request: Request): Observable<IFmtResponse<GetMenuItemResponse>> {
    const observable = from(this.menuItemService.findOne(body, request));
    return throwControllerExceptions(observable);
  }

  @Put('update')
  @ApiOperation({ summary: '更新菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(MenuItemUpdateModel.schema))
  update(@Body() body: MenuItemUpdateModel, @Req() request: Request): Observable<IFmtResponse<UpdateMenuItemResponse>> {
    const observable = from(this.menuItemService.update(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DeleteMenuItemModel.schema))
  delete(@Body() body: DeleteMenuItemModel, @Req() request: Request): Observable<IFmtResponse<DeleteMenuItemResponse>> {
    const observable = from(this.menuItemService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('batchDelete')
  @ApiOperation({ summary: '批量删除菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(BatchDeleteMenuItemModel.schema))
  batchDelete(@Body() body: BatchDeleteMenuItemModel, @Req() request: Request): Observable<IFmtResponse<BatchDeleteMenuItemResponse>> {
    const observable = from(this.menuItemService.batchDelete(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('findAll')
  @ApiOperation({ summary: '获取所有菜单项' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  findAll(@Req() request: Request): Observable<IFmtResponse<FindAllMenuItemResponse>> {
    const observable = from(this.menuItemService.findAll(request));
    return throwControllerExceptions(observable);
  }

  @Get('tree')
  @ApiOperation({ summary: '获取菜单树结构' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getMenuTree(@Req() request: Request): Observable<IFmtResponse<GetMenuTreeResponse>> {
    const observable = from(this.menuItemService.getMenuTree(request));
    return throwControllerExceptions(observable);
  }

  @Put('updateOrder')
  @ApiOperation({ summary: '更新菜单项排序' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UpdateMenuItemOrderModel.schema))
  updateOrder(@Body() body: UpdateMenuItemOrderModel, @Req() request: Request): Observable<IFmtResponse<UpdateMenuItemResponse>> {
    const observable = from(this.menuItemService.updateOrder(body, request));
    return throwControllerExceptions(observable);
  }

  @Put('toggleActive')
  @ApiOperation({ summary: '切换菜单项激活状态' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  toggleActive(@Body() body: { id: string }, @Req() request: Request): Observable<IFmtResponse<UpdateMenuItemResponse>> {
    const observable = from(this.menuItemService.toggleActive(body, request));
    return throwControllerExceptions(observable);
  }

  @Get('stats')
  @ApiOperation({ summary: '获取菜单项统计信息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getStats(@Req() request: Request): Observable<IFmtResponse<GetMenuItemStatsResponse>> {
    const observable = from(this.menuItemService.getStats(request));
    return throwControllerExceptions(observable);
  }

  @Post('seed/custom')
  @ApiOperation({ summary: '从自定义数据创建菜单项（管理员）' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MENU_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  seedCustomMenuItems(@Body() body: { menuData: ExternalMenuData[] }, @Req() request: Request): Observable<IFmtResponse<void>> {
    const { _id: userId } = get(request, 'user');
    const observable = from(this.menuItemSeedService.seedMenuItemsFromData(body.menuData, userId));
    return throwControllerExceptions(observable);
  }
} 