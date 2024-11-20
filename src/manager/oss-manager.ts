import { post } from '@/utils/http';
export class OssManager {
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  public async uploadFileHttp<T> (url: string, data?: any): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.ossServicePath, url, data, {
      'auth-token': config.ossAuthToken,
    });
    return res;
  }

  public async getFileHttp<T> (url: string, data?: any): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.ossServicePath, url, data, {
      'auth-token': config.ossAuthToken,
    });
    return res;
  }
}
