import { post } from '@/utils/http';

export class EventRegistryManager {
  private readonly baseUrl = 'https://eventregistry.org';

  public async getArticles<T>(url: string, data?: unknown): Promise<T> {
    return post<T>(this.baseUrl, url, data);
  }
}
