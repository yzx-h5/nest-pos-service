import { post } from '@/utils/http';

export class AiManager {
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  public async completions<T> (url: string, data?: any): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.aiServicePath, url, data, {
      'authorization': `Bearer ${config.aiToken}`,
    });
    return res;
  }

  public async moderations<T> (url: string, data?: any): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.aiImageReviewerPath, url, data, {
      'authorization': `Bearer ${config.aiImageReviewerToken}`,
    });
    return res;
  }
}
