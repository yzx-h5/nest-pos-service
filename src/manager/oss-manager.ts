import { post } from '@/utils/http';
export class OssManager {
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  public async uploadFileHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(this.config.ossServicePath, url, data, {
      'auth-token': this.config.ossAuthToken,
    });
    return res;
  }

  public async getFileHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(this.config.ossServicePath, url, data, {
      'auth-token': this.config.ossAuthToken,
    });
    return res;
  }
}
