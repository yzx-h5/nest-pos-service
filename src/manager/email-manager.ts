import { post } from '@/utils/http';
export class EmailManager {
  private apolloConfig;
  private config: any;

  constructor(configService) {
    this.config = configService;
  }

  async onModuleInit() {
    this.apolloConfig = await this.config.getApolloConfig();
  }

  public async sendEmailHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(this.apolloConfig.emailServicePath, url, data, {
      'auth-token': this.apolloConfig.emailAuthToken,
    });
    return res;
  }
}
