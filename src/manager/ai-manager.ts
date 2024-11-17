import { post } from '@/utils/http';

export class AiManager {
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  public async completions<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(this.config.aiServicePath, url, data, {
      'authorization': `Bearer ${this.config.aiToken}`,
    });
    return res;
  }
}
