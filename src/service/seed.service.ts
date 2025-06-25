import { Injectable, Logger } from '@nestjs/common';
import { ApiDAO } from '@/db/service/api-dao';
import { Action, ActionTranslations } from '@/domain';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly apiDAO: ApiDAO
  ) {}

  // 将 Action 枚举中的权限常量存储到数据库
  async seedActionPermissions(userId?: string) {
    const actionConfigs = [];
    let index = 1;

    // 遍历 Action 枚举，生成配置
    for (const [key, value] of Object.entries(Action)) {
      actionConfigs.push({
        id: `action_${index.toString().padStart(3, '0')}`,
        key: key, // 枚举的键名，如 PRODUCT_CREATE
        value: value, // 枚举的值，如 PRODUCT>CREATE
        description: this.generateDescription(key)
      });
      index++;
    }

    const results = [];
    for (const config of actionConfigs) {
      try {
        const result = await this.apiDAO.create({
          ...config,
          uid: userId || null, // 如果提供了用户ID则关联，否则为系统配置
          createdTime: new Date(),
          updateTime: new Date(),
        });
        results.push({ success: true, config: config.key, result });
        this.logger.log(`成功创建权限配置: ${config.key} -> ${config.value}`);
      } catch (error) {
        results.push({ success: false, config: config.key, error: error.message });
        this.logger.error(`创建权限配置失败: ${config.key} - ${error.message}`, error.stack);
      }
    }

    return {
      total: actionConfigs.length,
      success: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      details: results
    };
  }

  // 根据 Action 枚举值生成描述
  private generateDescription(actionKey: string): string {
    const actionValue = Action[actionKey];
    if (!actionValue) {
      return `${actionKey}权限`;
    }

    // 直接从 Action 枚举值解析信息
    if (actionValue.includes('>')) {
      // 格式: MODULE>ACTION (如 PRODUCT>CREATE)
      const [module, action] = actionValue.split('>');
      return `${this.translateAction(action)}${this.translateModule(module)}权限`;
    } else {
      return `${this.translateSpecial(actionValue)}权限`;
    }
  }

  private translateModule(module: string): string {
    return ActionTranslations.modules[module] || module;
  }

  private translateAction(action: string): string {
    return ActionTranslations.actions[action] || action;
  }

  private translateSpecial(value: string): string {
    return ActionTranslations.special[value] || value;
  }
} 