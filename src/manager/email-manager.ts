import { configuration } from '@/configuration';
import { post } from '@/utils/http';
export class EmailManager {
  public async sendEmailHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(configuration.emailServicePath, url, data, {
      'auth-token': configuration.emailAuthToken,
    });
    return res;
  }
}
