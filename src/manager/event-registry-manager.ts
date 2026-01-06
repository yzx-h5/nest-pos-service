import { post } from '@/utils/http';

export class EventRegistryManager {
  private readonly baseUrl = 'https://eventregistry.org';

  public async getArticles<T>(data?: unknown): Promise<T> {
    return post<T>(this.baseUrl, '/api/v1/article/getArticles', data);
  }
}
