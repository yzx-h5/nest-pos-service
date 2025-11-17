import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards,
  UseInterceptors,
  HttpCode,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, from } from 'rxjs';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { TemplateService } from '@/service/template.service';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { Action } from '@/domain/action';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { throwControllerExceptions } from '@/utils/common';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateTemplateResponse,
  GetTemplateResponse,
  UpdateTemplateResponse,
  DeleteTemplateResponse,
  BatchDeleteTemplateResponse,
  CloneTemplateResponse,
  QueryTemplateResponse,
  FindAllTemplateResponse,
  GetTemplateStatsResponse,
} from '@/domain/template';

import {
  CreateTemplateModel,
  createTemplateSchema,
  UpdateTemplateModel,
  updateTemplateSchema,
  GetTemplateModel,
  getTemplateSchema,
  DeleteTemplateModel,
  deleteTemplateSchema,
  BatchDeleteTemplateModel,
  batchDeleteTemplateSchema,
  CloneTemplateModel,
  cloneTemplateSchema,
  QueryTemplateModel,
  queryTemplateSchema,
} from '@/joi-validation/model/template';

@ApiTags('Template')
@ApiBearerAuth()
@Controller('template')
export class TemplateController {
  constructor(private readonly templateService: TemplateService) {}

  /**
   * 创建模板
   */
  @Post('create')
  @ApiOperation({ summary: '创建模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  create(
    @Body(new JoiValidationPipe(createTemplateSchema)) body: CreateTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<CreateTemplateResponse>> {
    const observable = from(this.templateService.create(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取模板详情
   */
  @Post('get')
  @ApiOperation({ summary: '获取模板详情' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getById(
    @Body(new JoiValidationPipe(getTemplateSchema)) body: GetTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<GetTemplateResponse>> {
    const observable = from(this.templateService.getById(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 更新模板
   */
  @Post('update')
  @ApiOperation({ summary: '更新模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  update(
    @Body(new JoiValidationPipe(updateTemplateSchema)) body: UpdateTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<UpdateTemplateResponse>> {
    const observable = from(this.templateService.update(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 删除模板
   */
  @Post('delete')
  @ApiOperation({ summary: '删除模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  delete(
    @Body(new JoiValidationPipe(deleteTemplateSchema)) body: DeleteTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<DeleteTemplateResponse>> {
    const observable = from(this.templateService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 批量删除模板
   */
  @Post('batchDelete')
  @ApiOperation({ summary: '批量删除模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  batchDelete(
    @Body(new JoiValidationPipe(batchDeleteTemplateSchema)) body: BatchDeleteTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<BatchDeleteTemplateResponse>> {
    const observable = from(this.templateService.batchDelete(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 克隆模板
   */
  @Post('clone')
  @ApiOperation({ summary: '克隆模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  clone(
    @Body(new JoiValidationPipe(cloneTemplateSchema)) body: CloneTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<CloneTemplateResponse>> {
    const observable = from(this.templateService.clone(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 分页查询模板列表
   */
  @Post('query')
  @ApiOperation({ summary: '分页查询模板列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  query(
    @Body(new JoiValidationPipe(queryTemplateSchema)) body: QueryTemplateModel,
    @Req() request: Request
  ): Observable<IFmtResponse<QueryTemplateResponse>> {
    const observable = from(this.templateService.query(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 查询所有模板(不分页)
   */
  @Post('findAll')
  @ApiOperation({ summary: '查询所有模板' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  findAll(@Body() body: Record<string, unknown>, @Req() request: Request): Observable<IFmtResponse<FindAllTemplateResponse>> {
    const observable = from(this.templateService.findAll(body, request));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取模板统计
   */
  @Post('stats')
  @ApiOperation({ summary: '获取模板统计' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.TEMPLATE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getStats(@Req() request: Request): Observable<IFmtResponse<GetTemplateStatsResponse>> {
    const observable = from(this.templateService.getStats(request));
    return throwControllerExceptions(observable);
  }
}

