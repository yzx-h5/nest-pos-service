import { from} from 'rxjs';
import { Request } from 'express';
import {
  Body,
  Controller,
  HttpCode,
  Req,
  Post,
  UseInterceptors,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { ApiOperation, ApiTags, ApiHeader, ApiCreatedResponse, ApiBody } from '@nestjs/swagger';

import { Action } from '@/domain';
import { OpenaiService } from '@/service/openai.service';
import { throwControllerExceptions } from '@/utils/common';
import { MessageStructure, OpenAIChatRequest } from '@/joi-validation/model';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';

@ApiTags('操作AI集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('ai')
export class OpenaiController {
  constructor(private readonly openaiService: OpenaiService) {}

  @Post('completions')
  @ApiOperation({ 
    summary: '请求对话',
    description: '向AI模型发送对话请求，返回JSON格式响应'
  })
  @ApiBody({
    type: MessageStructure,
    description: '对话请求参数',
    examples: {
      example1: {
        summary: '基础对话请求',
        value: {
          messages: [
            {
              role: 'user',
              content: '你是什么模型？'
            }
          ],
          max_tokens: 512,
          temperature: 0.7,
          top_p: 0.7,
          top_k: 50
        }
      }
    }
  })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.OPENAI_COMPLETIONS))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(MessageStructure.schema))
  completions(@Body() body: OpenAIChatRequest, @Req() request: Request) {
    const observable = from(this.openaiService.completions(body, request));
    return throwControllerExceptions(observable);
  }
}


