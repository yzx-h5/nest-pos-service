import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { omitBy } from 'lodash';

import { EventRegistryConfigModel, EventRegistryConfigUpdateRequest } from '@/domain/event-registry';
import { execDAOCommand } from '@/utils/mongo';

const DEFAULT_CONFIG_KEY = 'default';

@Injectable()
export class EventRegistryConfigDAO {
  private readonly logger = new Logger(EventRegistryConfigDAO.name);

  constructor(
    @InjectModel('EventRegistryConfig')
    private readonly eventRegistryConfigModel: Model<EventRegistryConfigModel>,
  ) {}

  async getConfig(): Promise<EventRegistryConfigModel> {
    let result: EventRegistryConfigModel | null;

    await execDAOCommand(
      async () => {
        result = await this.eventRegistryConfigModel
          .findOne({ key: DEFAULT_CONFIG_KEY })
          .exec();

        if (!result) {
          const created = await this.eventRegistryConfigModel.create([{ key: DEFAULT_CONFIG_KEY }]);
          result = created[0] as unknown as EventRegistryConfigModel;
        }
      },
      '获取Event Registry配置失败',
      this.eventRegistryConfigModel,
    );

    return result as EventRegistryConfigModel;
  }

  async updateConfig(update: EventRegistryConfigUpdateRequest): Promise<EventRegistryConfigModel> {
    let result: EventRegistryConfigModel | null;
    const updateData = omitBy(update, (value) => value === undefined);

    await execDAOCommand(
      async () => {
        result = await this.eventRegistryConfigModel
          .findOneAndUpdate(
            { key: DEFAULT_CONFIG_KEY },
            {
              $set: {
                ...updateData,
                updateTime: new Date(),
              },
            },
            { new: true, upsert: true, setDefaultsOnInsert: true },
          )
          .exec();
      },
      '更新Event Registry配置失败',
      this.eventRegistryConfigModel,
    );

    this.logger.log('Event Registry配置已更新');
    return result as EventRegistryConfigModel;
  }
}
