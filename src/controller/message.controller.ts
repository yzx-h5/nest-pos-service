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
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags, ApiCreatedResponse } from '@nestjs/swagger';
import { MessageService } from '@/service/message.service';
import { AuthenticatedRequest } from '@/types/request.types';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { PoliciesGuard } from '@/guard/policies.guard';
import { CheckPolicies } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { Action } from '@/domain';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { throwControllerExceptions } from '@/utils/common';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { IFmtResponse } from '@/domain/response/response.types';
import { MessageQueryDto, MessageModel, MessageStats, QueryMessageResponse } from '@/domain/message';

@ApiTags('消息管理')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('message')
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  /**
   * 查询消息列表
   */
  @Post('query')
  @ApiOperation({ summary: '查询消息列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  query(@Body() body: Omit<MessageQueryDto, 'uid'>, @Req() request: Request): Observable<IFmtResponse<QueryMessageResponse>> {
    const observable = from(this.messageService.queryMessages(request as AuthenticatedRequest, body));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取消息详情
   */
  @Post('getById')
  @ApiOperation({ summary: '获取消息详情' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_GETBYID))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getById(@Body() body: { messageId: string }, @Req() request: Request): Observable<IFmtResponse<MessageModel>> {
    const observable = from(this.messageService.getMessageById(body.messageId));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取消息统计
   */
  @Post('getStats')
  @ApiOperation({ summary: '获取消息统计' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getStats(@Body() body: Record<string, never>, @Req() request: Request): Observable<IFmtResponse<MessageStats>> {
    const observable = from(this.messageService.getMessageStats(request as AuthenticatedRequest));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取未读消息数量
   */
  @Post('getUnreadCount')
  @ApiOperation({ summary: '获取未读消息数量' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getUnreadCount(@Body() body: Record<string, never>, @Req() request: Request): Observable<IFmtResponse<{ unreadCount: number }>> {
    const observable = from(this.messageService.getUnreadCount(request as AuthenticatedRequest));
    return throwControllerExceptions(observable);
  }

  /**
   * 标记消息为已读
   */
  @Post('markAsRead')
  @ApiOperation({ summary: '标记消息为已读' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  markAsRead(@Body() body: { messageId: string }, @Req() request: Request): Observable<IFmtResponse<MessageModel>> {
    const observable = from(this.messageService.markAsRead(body.messageId));
    return throwControllerExceptions(observable);
  }

  /**
   * 批量标记消息为已读
   */
  @Post('batchMarkAsRead')
  @ApiOperation({ summary: '批量标记消息为已读' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  batchMarkAsRead(@Body() body: { messageIds: string[] }, @Req() request: Request): Observable<IFmtResponse<number>> {
    const observable = from(this.messageService.markMultipleAsRead(body.messageIds));
    return throwControllerExceptions(observable);
  }

  /**
   * 标记所有消息为已读
   */
  @Post('markAllAsRead')
  @ApiOperation({ summary: '标记所有消息为已读' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_UPDATE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  markAllAsRead(@Body() body: Record<string, never>, @Req() request: Request): Observable<IFmtResponse<{ modifiedCount: number }>> {
    const observable = from(this.messageService.markAllAsRead(request as AuthenticatedRequest));
    return throwControllerExceptions(observable);
  }

  /**
   * 删除消息
   */
  @Delete('delete')
  @ApiOperation({ summary: '删除消息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  delete(@Body() body: { messageId: string }, @Req() request: Request): Observable<IFmtResponse<MessageModel>> {
    const observable = from(this.messageService.deleteMessage(body.messageId));
    return throwControllerExceptions(observable);
  }

  /**
   * 批量删除消息
   */
  @Delete('batchDelete')
  @ApiOperation({ summary: '批量删除消息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  batchDelete(@Body() body: { messageIds: string[] }, @Req() request: Request): Observable<IFmtResponse<number>> {
    const observable = from(this.messageService.deleteMultipleMessages(body.messageIds));
    return throwControllerExceptions(observable);
  }

  /**
   * 获取关联业务的消息
   */
  @Post('getByRelatedId')
  @ApiOperation({ summary: '获取关联业务的消息' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.MESSAGE_QUERY))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  getByRelatedId(
    @Body() body: { relatedId: string; relatedType: string },
    @Req() request: Request,
  ): Observable<IFmtResponse<MessageModel[]>> {
    const observable = from(
      this.messageService.getMessagesByRelatedId(request as AuthenticatedRequest, body.relatedId, body.relatedType),
    );
    return throwControllerExceptions(observable);
  }
}
