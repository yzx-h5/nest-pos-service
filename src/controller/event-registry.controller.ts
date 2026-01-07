import { from, Observable } from 'rxjs';
import {
  Body,
  Controller,
  HttpCode,
  Get,
  Post,
  Put,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Action } from '@/domain';
import { EventRegistryService } from '@/service/event-registry.service';
import { EventRegistryConfigService } from '@/service/event-registry-config.service';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { throwControllerExceptions } from '@/utils/common';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  EventRegistryArticlesModel,
  EventRegistryArticlesRequest,
  EventRegistryConfigUpdateModel,
  EventRegistryConfigUpdateRequest,
  QueryTableModel,
} from '@/joi-validation/model';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { EventRegistryArticlesResponse, EventRegistryConfigModel, EventRegistrySyncResult, QueryEventRegistryArticlesResponse } from '@/domain/event-registry';

@ApiTags('Event Registry')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('event-registry')
export class EventRegistryController {
  constructor(
    private readonly eventRegistryService: EventRegistryService,
    private readonly eventRegistryConfigService: EventRegistryConfigService,
  ) {}

  @Post('articles')
  @ApiOperation({ summary: '获取 Event Registry 文章列表' })
  @ApiBody({ type: EventRegistryArticlesModel })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.EVENT_REGISTRY_GET_ARTICLES))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(EventRegistryArticlesModel.schema))
  getArticles(@Body() body: EventRegistryArticlesRequest): Observable<IFmtResponse<EventRegistryArticlesResponse>> {
    const observable = from(this.eventRegistryService.getArticles(body));
    return throwControllerExceptions(observable);
  }

  @Post('articles/query')
  @ApiOperation({ summary: '分页查询 Event Registry 文章' })
  @ApiBody({ type: QueryTableModel })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.EVENT_REGISTRY_GET_ARTICLES))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  queryArticles(@Body() body: QueryTableModel): Observable<IFmtResponse<QueryEventRegistryArticlesResponse>> {
    const observable = from(this.eventRegistryService.query(body));
    return throwControllerExceptions(observable);
  }

  @Post('articles/sync')
  @ApiOperation({ summary: '拉取并入库 Event Registry 文章' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.EVENT_REGISTRY_GET_ARTICLES))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  fetchAndStoreDefaultArticles(): Observable<IFmtResponse<EventRegistrySyncResult>> {
    const observable = from(this.eventRegistryService.fetchAndStoreDefaultArticles());
    return throwControllerExceptions(observable);
  }

  @Get('config')
  @ApiOperation({ summary: '获取 Event Registry 配置' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.EVENT_REGISTRY_CONFIG_GET))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getConfig(): Observable<IFmtResponse<EventRegistryConfigModel>> {
    const observable = from(this.eventRegistryConfigService.getConfig());
    return throwControllerExceptions(observable);
  }

  @Put('config')
  @ApiOperation({ summary: '更新 Event Registry 配置' })
  @ApiBody({ type: EventRegistryConfigUpdateModel })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.EVENT_REGISTRY_CONFIG_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(EventRegistryConfigUpdateModel.schema))
  updateConfig(
    @Body() body: EventRegistryConfigUpdateRequest,
  ): Observable<IFmtResponse<EventRegistryConfigModel>> {
    const observable = from(this.eventRegistryConfigService.updateConfig(body));
    return throwControllerExceptions(observable);
  }
}
