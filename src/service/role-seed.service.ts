import { Injectable, Logger } from '@nestjs/common';
import { RoleDAO } from '@/db/service/role-dao';
import { DEFAULT_ROLES } from '@/domain/permissions';

@Injectable()
export class RoleSeedService {
  private readonly logger = new Logger(RoleSeedService.name);

  constructor(
    private readonly roleDAO: RoleDAO
  ) {}

  async seedDefaultRoles(): Promise<void> {
    try {
      const existingRoles = await this.roleDAO.findAllActive();
      if (existingRoles.length > 0) {
        this.logger.log('角色数据已存在，跳过种子数据初始化');
        return;
      }

      for (const role of DEFAULT_ROLES) {
        try {
          await this.roleDAO.create({
            ...role,
            createdTime: new Date(),
            updateTime: new Date()
          });
          this.logger.log(`创建默认角色: ${role.roleName}`);
        } catch (error) {
          this.logger.error(`创建角色失败 ${role.roleName}:`, error.message);
        }
      }

      this.logger.log('角色种子数据初始化完成');
    } catch (error) {
      this.logger.error('角色种子数据初始化失败:', error);
    }
  }
} 