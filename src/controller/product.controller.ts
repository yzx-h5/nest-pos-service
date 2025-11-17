import { from, Observable } from 'rxjs';
import { Request } from 'express';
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
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';

import { Action } from '@/domain';
import { ProductService } from '@/service/product.service';
import { CollectModel, DeleteByPidModel, GetByPidModel, QueryTableModel, ProductModel, UpdateProductStatusModel } from '@/joi-validation/model';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CacheInterceptor } from '@/interceptors/cache.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateProductResponse,
  UpdateProductResponse,
  DeleteProductResponse,
  GetProductResponse,
  CollectProductResponse,
  CancelCollectProductResponse,
  QueryProductResponse,
  UpdateProductStatusResponse,
} from '@/domain/product';

@ApiTags('操作product集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post('create')
  @ApiOperation({ summary: '创建产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(ProductModel.schema))
  create(@Body() body: ProductModel, @Req() request: Request): Observable<IFmtResponse<CreateProductResponse>> {
    const observable = from(this.productService.create(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('collect')
  @ApiOperation({ summary: '收藏产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_COLLECT))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(CollectModel.schema))
  collect(@Body() body: CollectModel, @Req() request: Request): Observable<IFmtResponse<CollectProductResponse>> {
    const observable = from(this.productService.collect(body, request));
    return throwControllerExceptions(observable);
  }


  @Post('cancelCollect')
  @ApiOperation({ summary: '取消收藏' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_CANCEL_COLLECT))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(CollectModel.schema))
  cancelCollect(@Body() body: CollectModel, @Req() request: Request): Observable<IFmtResponse<CancelCollectProductResponse>> {
    const observable = from(this.productService.cancelCollect(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DeleteByPidModel.schema))
  delete(@Body() body: DeleteByPidModel, @Req() request: Request): Observable<IFmtResponse<DeleteProductResponse>> {
    const observable = from(this.productService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询公开产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_FINDALL))
  @UseInterceptors(LoggingInterceptor, CacheInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  query(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryProductResponse>> {
    const observable = from(this.productService.query(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('queryCollected')
  @ApiOperation({ summary: '分页查询收藏产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_FINDALL))
  @UseInterceptors(LoggingInterceptor, CacheInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  queryCollected(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryProductResponse>> {
    const observable = from(this.productService.queryCollected(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('queryMyProducts')
  @ApiOperation({ summary: '分页查询我的产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_FINDALL))
  @UseInterceptors(LoggingInterceptor, CacheInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  queryMyProducts(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryProductResponse>> {
    const observable = from(this.productService.queryMyProducts(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('getById')
  @ApiOperation({ summary: '根据pid查询产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_GETBYID))
  @UseInterceptors(LoggingInterceptor, CacheInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetByPidModel.schema))
  get(@Body() body: GetByPidModel, @Req() request: Request): Observable<IFmtResponse<GetProductResponse>> {
    const observable = from(this.productService.findOne(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('update')
  @ApiOperation({ summary: '更新产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(ProductModel.schema))
  update(@Body() body: ProductModel, @Req() request: Request): Observable<IFmtResponse<UpdateProductResponse>> {
    const observable = from(this.productService.update(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('admin/updateStatus')
  @ApiOperation({ summary: '管理员更新产品状态' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UpdateProductStatusModel.schema))
  updateStatus(@Body() body: UpdateProductStatusModel, @Req() request: Request): Observable<IFmtResponse<UpdateProductStatusResponse>> {
    const observable = from(this.productService.updateProductStatus(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('admin/queryAll')
  @ApiOperation({ summary: '管理员分页查询全部产品' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_ADMIN_FINDALL))
  @UseInterceptors(LoggingInterceptor, CacheInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  adminQueryAll(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryProductResponse>> {
    const observable = from(this.productService.adminQueryAll(body, request));
    return throwControllerExceptions(observable);
  }
}
