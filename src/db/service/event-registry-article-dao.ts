import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';

import { EventRegistryArticleModel, EventRegistryArticleRecord, QueryEventRegistryArticlesResponse } from '@/domain/event-registry';
import { execDAOCommand } from '@/utils/mongo';
import { QueryTableModel } from '@/joi-validation/model';
import { buildRegexFilters } from '@/utils/common';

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

  async query(body: QueryTableModel): Promise<QueryEventRegistryArticlesResponse> {
    const { page, pageSize, sortBy, sortOrder, filters = {} } = body;

    // 构建排序对象，如果主排序字段不是 _id，则添加 _id 作为辅助排序以确保排序稳定性
    const sortObj: Record<string, number> = {
      [sortBy]: sortOrder === 'asc' ? 1 : -1,
    };
    if (sortBy !== '_id') {
      sortObj._id = sortOrder === 'asc' ? 1 : -1;
    }

    const pipeline = [
      {
        $match: buildRegexFilters(filters),
      },
      {
        $sort: sortObj,
      },
      {
        $skip: (page - 1) * pageSize,
      },
      {
        $limit: pageSize,
      },
    ];

    let records;
    await execDAOCommand(
      async () => {
        records = await this.eventRegistryArticleModel
          .aggregate(pipeline as PipelineStage[])
          .exec();
      },
      '查询Event Registry文章失败',
      this.eventRegistryArticleModel,
    );

    let total;
    await execDAOCommand(
      async () => {
        total = await this.eventRegistryArticleModel.countDocuments(buildRegexFilters(filters)).exec();
      },
      '统计Event Registry文章总数失败',
      this.eventRegistryArticleModel,
    );

    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }
}
