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
        return;
      }

      for (const role of DEFAULT_ROLES) {
        try {
          await this.roleDAO.create({
            ...role,
            createdTime: new Date(),
            updateTime: new Date()
          });
        } catch (error) {
          this.logger.error(`创建角色失败 ${role.roleName}:`, error.message);
        }
      }
    } catch (error) {
      this.logger.error('角色种子数据初始化失败:', error);
    }
  }
} 