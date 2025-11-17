import { Injectable } from '@nestjs/common';
import { Request } from 'express';

import { ApolloConfigService } from '@/service/apollo.service';
import { AiManager } from '@/manager/ai-manager';
import { OpenAIChatRequest } from '@/joi-validation/model/message-structure';

/**
 * OpenAI completions 响应接口
 */
export interface OpenAICompletionsResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  [key: string]: unknown;
}

@Injectable()
export class OpenaiService {
  private aiManager: AiManager;

  constructor(
    private readonly configService: ApolloConfigService
  ) {
    this.aiManager = new AiManager({
      getApolloConfig: async () => Promise.resolve({
        aiServicePath: configService.getApolloConfig().aiServicePath,
        aiToken: configService.getApolloConfig().aiToken,
        aiImageReviewerPath: configService.getApolloConfig().aiImageReviewerPath,
        aiImageReviewerToken: configService.getApolloConfig().aiImageReviewerToken,
      }),
    });
  }
  
  async completions<T = OpenAICompletionsResponse>(body: OpenAIChatRequest, request: Request): Promise<T> {
    try {
      const result = await this.aiManager.completions<T>('/completions', body);
      return result;
    } catch (error) {
      return error as T;
    }
  }
}
