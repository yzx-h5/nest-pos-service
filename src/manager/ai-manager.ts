import { configuration } from '@/configuration';
import { post } from '@/utils/http';

export class AiManager {
  public async completions<T> (url: string, data?: any): Promise<T> {
    const res = await post<T>(configuration.aiServicePath, url, data, {
      'authorization': `Bearer ${configuration.aiToken}`,
    });
    return res;
  }
}
