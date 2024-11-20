import { post } from '@/utils/http';
export class EmailManager {
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  public async sendEmailHttp<T> (url: string, data?: any): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.emailServicePath, url, data, {
      'auth-token': config.emailAuthToken,
    });
    return res;
  }
}
