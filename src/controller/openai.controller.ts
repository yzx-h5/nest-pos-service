import { from} from 'rxjs';
import {
  Body,
  Controller,
  Post,
  UseInterceptors,
  HttpCode,
  UseGuards,
  Req,
} from '@nestjs/common';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { ApiOperation, ApiTags, ApiHeader, ApiCreatedResponse } from '@nestjs/swagger';

import { Action } from '@/domain';
import { OpenaiService } from '@/servise/openai.service';
import { throwControllerExceptions } from '@/utils/common';
import {  } from '@/joi-validation/model';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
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
  @ApiOperation({ summary: '请求对话' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.PRODUCT_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  completions(@Body() body: any, @Req() request: Request) {
    const observable = from(this.openaiService.completions(body, request));
    return throwControllerExceptions(observable);
  }
}


