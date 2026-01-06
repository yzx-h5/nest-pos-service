import { Injectable } from '@nestjs/common';

import { EventRegistryConfigDAO } from '@/db/service/event-registry-config-dao';
import { EventRegistryConfigModel, EventRegistryConfigUpdateRequest } from '@/domain/event-registry';

@Injectable()
export class EventRegistryConfigService {
  constructor(private readonly eventRegistryConfigDAO: EventRegistryConfigDAO) {}

  async getConfig(): Promise<EventRegistryConfigModel> {
    return this.eventRegistryConfigDAO.getConfig();
  }

  async updateConfig(update: EventRegistryConfigUpdateRequest): Promise<EventRegistryConfigModel> {
    return this.eventRegistryConfigDAO.updateConfig(update);
  }

  async updateLastTriggeredDate(date: string): Promise<EventRegistryConfigModel> {
    return this.eventRegistryConfigDAO.updateConfig({ lastTriggeredDate: date });
  }
}
