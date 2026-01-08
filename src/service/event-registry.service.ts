import { Injectable } from '@nestjs/common';

import { EventRegistryManager } from '@/manager/event-registry-manager';
import { configuration } from '@/configuration';
import { EventRegistryArticlesRequest, QueryTableModel } from '@/joi-validation/model';
import { EventRegistryArticlesResponse, EventRegistryArticleRecord, EventRegistrySyncResult, QueryEventRegistryArticlesResponse } from '@/domain/event-registry';
import { QueueManager } from '@/utils/queue-manager';
import { EventRegistryConfigService } from '@/service/event-registry-config.service';
import { EventRegistryArticleDAO } from '@/db/service/event-registry-article-dao';

@Injectable()
export class EventRegistryService {
  private readonly eventRegistryManager = new EventRegistryManager();

  constructor(
    private readonly queueManager: QueueManager,
    private readonly eventRegistryConfigService: EventRegistryConfigService,
    private readonly eventRegistryArticleDAO: EventRegistryArticleDAO,
  ) {}

  async getArticles(params: EventRegistryArticlesRequest): Promise<EventRegistryArticlesResponse> {
    const payload = this.buildArticlesPayload({
      keyword: params.keyword,
      articlesPage: params.articlesPage,
      articlesCount: params.articlesCount,
    });
    const response = await this.eventRegistryManager.getArticles<{ articles: EventRegistryArticlesResponse }>(configuration.eventRegistryApiPath, payload);
    return response.articles;
  }

  async query(body: QueryTableModel): Promise<QueryEventRegistryArticlesResponse> {
    try {
      const result = await this.eventRegistryArticleDAO.query(body);
      return result;
    } catch (error) {
      throw error;
    }
  }

  async fetchAndStoreDefaultArticles(): Promise<EventRegistrySyncResult> {
    const startTime = Date.now();
    const config = await this.eventRegistryConfigService.getConfig();
    const payload = this.buildArticlesPayload({
      keyword: '',
      articlesPage: config.articlesPage,
      articlesCount: config.articlesCount,
    });
    const response = await this.eventRegistryManager.getArticles<{ articles: EventRegistryArticlesResponse }>(configuration.eventRegistryApiPath, payload);
    const articles = response.articles;
    const results = Array.isArray(articles?.results) ? articles.results : [];

    const total = results.length;
    if (!total) {
      return {
        total: 0,
        success: 0,
        failed: 0,
        durationMs: Date.now() - startTime,
        failedIds: [],
      };
    }

    const enqueueResult = await this.enqueueArticleUpserts(results);

    return {
      total,
      success: enqueueResult.success,
      failed: enqueueResult.failed,
      durationMs: Date.now() - startTime,
      failedIds: enqueueResult.failedIds,
    };
  }

  private buildArticlesPayload(params: {
    keyword: string;
    articlesPage: number;
    articlesCount: number;
  }) {
    return {
      action: 'getArticles',
      keyword: params.keyword,
      sourceLocationUri: configuration.eventRegistrySourceLocationUri,
      ignoreSourceGroupUri: configuration.eventRegistryIgnoreSourceGroupUri,
      articlesPage: params.articlesPage,
      articlesCount: params.articlesCount,
      articlesSortBy: 'date',
      articlesSortByAsc: false,
      dataType: ['news', 'pr'],
      forceMaxDataTimeWindow: 31,
      resultType: 'articles',
      apiKey: configuration.eventRegistryApiKey,
    };
  }

  private async enqueueArticleUpserts(
    records: EventRegistryArticleRecord[],
  ): Promise<{ success: number; failed: number; failedIds: string[] }> {
    const cleanedRecords = this.sanitizeRecords(records);
    const failedIds: string[] = [];
    let success = 0;
    let failed = 0;
    let consecutiveFailedRecords = 0;
    const maxRetriesPerRecord = 3;

    for (const record of cleanedRecords) {
      let attempt = 0;
      let processed = false;

      while (attempt < maxRetriesPerRecord && !processed) {
        attempt += 1;
        try {
          await this.queueManager.addJob(
            configuration.eventRegistryQueueName,
            configuration.eventRegistryJobType,
            { records: [record] },
          );
          success += 1;
          processed = true;
          consecutiveFailedRecords = 0;
        } catch {
          if (attempt >= maxRetriesPerRecord) {
            failed += 1;
            failedIds.push(record.uri);
            consecutiveFailedRecords += 1;
          }
        }
      }

      // 如果连续两条记录在最大重试次数后仍然失败，则认为 DB 异常，终止后续入库
      if (consecutiveFailedRecords >= 2) {
        break;
      }
    }

    return { success, failed, failedIds };
  }

  private sanitizeRecords(records: EventRegistryArticleRecord[]): EventRegistryArticleRecord[] {
    if (!Array.isArray(records) || records.length === 0) {
      return [];
    }

    const seenUris = new Set<string>();
    const cleaned: EventRegistryArticleRecord[] = [];

    for (const record of records) {
      if (!record || !record.uri) {
        continue;
      }

      if (seenUris.has(record.uri)) {
        continue;
      }

      seenUris.add(record.uri);
      cleaned.push({
        ...record,
        title: record.title?.trim(),
        body: record.body?.trim(),
        url: record.url?.trim(),
      });
    }

    return cleaned;
  }
}
