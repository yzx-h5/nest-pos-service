import { configuration } from '@/configuration';
import { post } from '@/utils/http';
export class OssManager {
  public async uploadFileHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(configuration.ossServicePath, url, data, {
      'auth-token': configuration.ossAuthToken,
    });
    return res;
  }

  public async getFileHttp<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(configuration.ossServicePath, url, data, {
      'auth-token': configuration.ossAuthToken,
    });
    return res;
  }
}
