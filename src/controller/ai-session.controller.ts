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
  Param,
  Query,
  UseInterceptors,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';

import { Action } from '@/domain';
import { AISessionService } from '@/service/ai-session.service';
import {
  CreateAISessionModel,
  GetAISessionsModel,
  GetAISessionMessagesModel,
  CreateAISessionMessageModel,
  UpdateAISessionModel,
  BatchDeleteAISessionsModel,
} from '@/joi-validation/model/ai-session';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { throwControllerExceptions } from '@/utils/common';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateSessionResponse,
  GetSessionsResponse,
  GetSessionMessagesResponse,
  SaveMessageResponse,
  UpdateSessionResponse,
  DeleteSessionResponse,
  BatchDeleteSessionsResponse,
} from '@/domain/ai-session';

@ApiTags('AI会话管理')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('ai-sessions')
export class AISessionController {
  constructor(
    private readonly aiSessionService: AISessionService,
  ) {}

  @Post()
  @ApiOperation({ summary: '创建新会话' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_CREATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(201)
  @UsePipes(new JoiValidationPipe(CreateAISessionModel.schema))
  createSession(@Body() body: CreateAISessionModel, @Req() request: Request): Observable<IFmtResponse<CreateSessionResponse>> {
    const observable = from(this.aiSessionService.createSession(body, request));
    return throwControllerExceptions(observable);
  }

  @Get()
  @ApiOperation({ summary: '获取用户的会话列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_FINDALL))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetAISessionsModel.schema))
  getSessions(@Query() query: GetAISessionsModel, @Req() request: Request): Observable<IFmtResponse<GetSessionsResponse>> {
    const observable = from(this.aiSessionService.getSessions(query, request));
    return throwControllerExceptions(observable);
  }

  @Get(':sessionId/messages')
  @ApiOperation({ summary: '获取会话的消息列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_GET_MESSAGES))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(GetAISessionMessagesModel.schema))
  getSessionMessages(
    @Param('sessionId') sessionId: string,
    @Query() query: GetAISessionMessagesModel,
    @Req() request: Request,
  ): Observable<IFmtResponse<GetSessionMessagesResponse>> {
    const observable = from(this.aiSessionService.getSessionMessages(sessionId, query, request));
    return throwControllerExceptions(observable);
  }

  @Post(':sessionId/messages')
  @ApiOperation({ summary: '保存消息到会话' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_CREATE_MESSAGE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(201)
  @UsePipes(new JoiValidationPipe(CreateAISessionMessageModel.schema))
  saveMessage(
    @Param('sessionId') sessionId: string,
    @Body() body: CreateAISessionMessageModel,
    @Req() request: Request,
  ): Observable<IFmtResponse<SaveMessageResponse>> {
    const observable = from(this.aiSessionService.saveMessage(sessionId, body, request));
    return throwControllerExceptions(observable);
  }

  @Put(':sessionId')
  @ApiOperation({ summary: '更新会话信息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UpdateAISessionModel.schema))
  updateSession(
    @Param('sessionId') sessionId: string,
    @Body() body: UpdateAISessionModel,
    @Req() request: Request,
  ): Observable<IFmtResponse<UpdateSessionResponse>> {
    const observable = from(this.aiSessionService.updateSession(sessionId, body, request));
    return throwControllerExceptions(observable);
  }

  @Delete(':sessionId')
  @ApiOperation({ summary: '删除会话' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(204)
  deleteSession(@Param('sessionId') sessionId: string, @Req() request: Request): Observable<IFmtResponse<DeleteSessionResponse>> {
    const observable = from(this.aiSessionService.deleteSession(sessionId, request));
    return throwControllerExceptions(observable);
  }

  @Delete('batch')
  @ApiOperation({ summary: '批量删除会话' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.AI_SESSION_BATCH_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(BatchDeleteAISessionsModel.schema))
  batchDeleteSessions(@Body() body: BatchDeleteAISessionsModel, @Req() request: Request): Observable<IFmtResponse<BatchDeleteSessionsResponse>> {
    const observable = from(this.aiSessionService.batchDeleteSessions(body, request));
    return throwControllerExceptions(observable);
  }
}
