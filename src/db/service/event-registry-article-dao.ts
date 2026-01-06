import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { EventRegistryArticleModel, EventRegistryArticleRecord } from '@/domain/event-registry';
import { execDAOCommand } from '@/utils/mongo';

@Injectable()
export class EventRegistryArticleDAO {
  private readonly logger = new Logger(EventRegistryArticleDAO.name);

  constructor(
    @InjectModel('EventRegistryArticle')
    private readonly eventRegistryArticleModel: Model<EventRegistryArticleModel>,
  ) {}

  async clearAllArticles(): Promise<number> {
    const result = await execDAOCommand(
      () => this.eventRegistryArticleModel.deleteMany({}),
      '清空Event Registry文章失败',
      this.eventRegistryArticleModel,
    );

    const deletedCount = result.deletedCount ?? 0;
    this.logger.log(`Event Registry文章清空完成: deleted=${deletedCount}`);

    return deletedCount;
  }

  async upsertArticles(records: EventRegistryArticleRecord[]): Promise<{ upsertedCount: number; modifiedCount: number; matchedCount: number }> {
    if (!records.length) {
      return { upsertedCount: 0, modifiedCount: 0, matchedCount: 0 };
    }

    const now = new Date();
    const operations = records.map((record) => ({
      updateOne: {
        filter: { uri: record.uri },
        update: {
          $set: {
            ...record,
            updateTime: now,
          },
          $setOnInsert: {
            createdTime: now,
          },
        },
        upsert: true,
      },
    }));

    const result = await execDAOCommand(
      () => this.eventRegistryArticleModel.bulkWrite(operations, { ordered: false }),
      '批量写入Event Registry文章失败',
      this.eventRegistryArticleModel,
    );

    this.logger.log(`Event Registry文章写入完成: upserted=${result.upsertedCount}, modified=${result.modifiedCount}`);

    return {
      upsertedCount: result.upsertedCount,
      modifiedCount: result.modifiedCount,
      matchedCount: result.matchedCount,
    };
  }
}
