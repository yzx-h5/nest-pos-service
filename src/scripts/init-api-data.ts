import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../app.module';
import { SeedService } from '../service/seed.service';
import { Action } from '../domain';

async function initActionPermissions(userId?: string) {
  const logger = new Logger('InitActionPermissions');
  
  logger.log('开始初始化 Action 权限配置到数据库...');
  logger.log(`将要处理 ${Object.keys(Action).length} 个权限常量`);
  
  if (userId) {
    logger.log(`将关联到用户: ${userId}`);
  } else {
    logger.log('将创建为系统级配置（uid为null）');
  }
  
  const app = await NestFactory.createApplicationContext(AppModule);
  const seedService = app.get(SeedService);

  try {
    const result = await seedService.seedActionPermissions(userId);
    
    logger.log('初始化完成!');
    logger.log(`成功: ${result.success} 个`);
    logger.log(`失败: ${result.failed} 个`);
    logger.log(`总计: ${result.total} 个`);

    if (result.failed > 0) {
      logger.warn('失败详情:');
      result.details
        .filter(d => !d.success)
        .forEach(d => {
          logger.error(`${d.config}: ${d.error}`);
        });
    }

    logger.log('Action 权限配置初始化完成！');
    
  } catch (error) {
    logger.error('初始化过程中发生错误:', error.stack);
  }

  await app.close();
}

// 运行初始化
if (require.main === module) {
  initActionPermissions().catch(console.error);
}

export { initActionPermissions }; 