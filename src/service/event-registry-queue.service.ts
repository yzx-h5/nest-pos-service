import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Cron, SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';

import { QueueManager } from '@/utils/queue-manager';
import { QueueJob } from '@/domain/queue';
import { EventRegistryArticleDAO } from '@/db/service/event-registry-article-dao';
import { EventRegistryArticleRecord } from '@/domain/event-registry';
import { configuration } from '@/configuration';
import { EventRegistryConfigService } from '@/service/event-registry-config.service';
import { EventRegistryService } from '@/service/event-registry.service';

@Injectable()
export class EventRegistryQueueProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventRegistryQueueProcessorService.name);
  private isProcessing = false;
  private currentProcessCron = '';
  private currentSyncCron = '';

  constructor(
    private readonly queueManager: QueueManager,
    private readonly eventRegistryArticleDAO: EventRegistryArticleDAO,
    private readonly eventRegistryConfigService: EventRegistryConfigService,
    private readonly eventRegistryService: EventRegistryService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {}

  async onModuleInit() {
    await this.scheduleJobsFromConfig();
  }

  async onModuleDestroy() {
    this.removeCronJob('event-registry-process-queue');
    this.removeCronJob('event-registry-daily-sync');
  }

  @Cron('0 * * * * *')
  async refreshScheduleFromConfig(): Promise<void> {
    try {
      await this.scheduleJobsFromConfig();
    } catch (error) {
      this.logger.error('刷新Event Registry任务调度失败', error);
    }
  }

  private async scheduleJobsFromConfig(): Promise<void> {
    const config = await this.eventRegistryConfigService.getConfig();
    const nextProcessCron = this.buildProcessCron(config.processIntervalMs || 5000);
    const nextSyncCron = this.buildDailySyncCron(config.triggerTime || '00:00');

    if (nextProcessCron !== this.currentProcessCron) {
      this.currentProcessCron = nextProcessCron;
      this.replaceCronJob('event-registry-process-queue', nextProcessCron, () => {
        if (!this.isProcessing) {
          void this.processQueue();
        }
      });
    }

    if (nextSyncCron !== this.currentSyncCron) {
      this.currentSyncCron = nextSyncCron;
      this.replaceCronJob('event-registry-daily-sync', nextSyncCron, () => {
        void this.checkAndTriggerSync();
      });
    }
  }

  private buildProcessCron(intervalMs: number): string {
    const safeMs = Math.max(1000, intervalMs);
    const seconds = Math.max(1, Math.round(safeMs / 1000));

    if (seconds < 60) {
      return `*/${seconds} * * * * *`;
    }

    const minutes = Math.max(1, Math.round(seconds / 60));
    return `0 */${minutes} * * * *`;
  }

  private buildDailySyncCron(triggerTime: string): string {
    const [hourStr = '0', minuteStr = '0'] = triggerTime.split(':');
    const hour = Number(hourStr);
    const minute = Number(minuteStr);
    const safeHour = Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 0;
    const safeMinute = Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 0;

    return `0 ${safeMinute} ${safeHour} * * *`;
  }

  private replaceCronJob(name: string, cronTime: string, onTick: () => void): void {
    this.removeCronJob(name);
    const job = new CronJob(cronTime, (_onComplete: never) => onTick());
    this.schedulerRegistry.addCronJob(name, job);
    job.start();
  }

  private removeCronJob(name: string): void {
    try {
      const job = this.schedulerRegistry.getCronJob(name);
      job.stop();
      this.schedulerRegistry.deleteCronJob(name);
    } catch (error) {
      // ignore missing job
    }
  }

  private async processQueue(): Promise<void> {
    this.isProcessing = true;

    try {
      const config = await this.eventRegistryConfigService.getConfig();
      const maxConcurrency = Math.max(1, config.maxConcurrency || 1);
      const jobs: QueueJob[] = [];

      for (let i = 0; i < maxConcurrency; i += 1) {
        const job = await this.queueManager.getNextJob(configuration.eventRegistryQueueName);
        if (!job) {
          break;
        }
        jobs.push(job);
      }

      if (jobs.length === 0) {
        return;
      }

      await Promise.all(jobs.map((job) => this.processJob(job)));
    } catch (error) {
      this.logger.error('处理Event Registry队列时发生错误', error);
    } finally {
      this.isProcessing = false;
    }
  }

  private async checkAndTriggerSync(): Promise<void> {
    try {
      const config = await this.eventRegistryConfigService.getConfig();
      if (!config.enabled) {
        return;
      }

      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5);
      const today = now.toISOString().slice(0, 10);

      if (config.triggerTime !== currentTime) {
        return;
      }

      if (config.lastTriggeredDate === today) {
        return;
      }

      await this.eventRegistryArticleDAO.clearAllArticles();
      await this.eventRegistryService.fetchAndStoreDefaultArticles();
      await this.eventRegistryConfigService.updateLastTriggeredDate(today);
    } catch (error) {
      this.logger.error('Event Registry定时触发失败', error);
    }
  }

  private async processJob(job: QueueJob): Promise<void> {
    try {
      if (job.type !== configuration.eventRegistryJobType) {
        this.logger.warn(`未知的任务类型: ${job.type}`);
        await this.queueManager.failJob(
          configuration.eventRegistryQueueName,
          job.id,
          '未知的任务类型',
        );
        return;
      }

      const { records } = job.data as { records: EventRegistryArticleRecord[] };
      await this.eventRegistryArticleDAO.upsertArticles(records || []);
      await this.queueManager.completeJob(configuration.eventRegistryQueueName, job.id);
    } catch (error) {
      const errorInfo = {
        message: error.message,
        name: error.name,
      };
      this.logger.error(`Event Registry任务处理失败: ${job.id}`, errorInfo);
      await this.queueManager.failJob(configuration.eventRegistryQueueName, job.id, error.message);
    }
  }
}
