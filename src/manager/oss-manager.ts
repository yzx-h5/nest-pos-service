import { post } from '@/utils/http';
export class OssManager {
  private config: { getApolloConfig: () => Promise<{ ossServicePath: string; ossAuthToken: string }> };

  constructor(configService: { getApolloConfig: () => Promise<{ ossServicePath: string; ossAuthToken: string }> }) {
    this.config = configService;
  }

  public async uploadFileHttp<T> (url: string, data?: unknown): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.ossServicePath, url, data, {
      'auth-token': config.ossAuthToken,
    });
    return res;
  }

  public async getFileHttp<T> (url: string, data?: unknown): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.ossServicePath, url, data, {
      'auth-token': config.ossAuthToken,
    });
    return res;
  }
}
