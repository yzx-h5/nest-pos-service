import { post } from '@/utils/http';
export class EmailManager {
  private config: { getApolloConfig: () => Promise<{ emailServicePath: string; emailAuthToken: string }> };

  constructor(configService: { getApolloConfig: () => Promise<{ emailServicePath: string; emailAuthToken: string }> }) {
    this.config = configService;
  }

  public async sendEmailHttp<T> (url: string, data?: unknown): Promise<T> {
    const config = await this.config.getApolloConfig();
    const res = await post<T>(config.emailServicePath, url, data, {
      'auth-token': config.emailAuthToken,
    });
    return res;
  }
}
