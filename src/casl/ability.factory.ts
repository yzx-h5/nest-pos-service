import { get, includes, isArray } from 'lodash';
import {
  Ability,
  AbilityBuilder,
  ExtractSubjectType,
  InferSubjects,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';

import { Action, Article, UserRole } from '@/domain';
import { RoleCode } from '@/domain/permissions';

export type AppAbility = Ability<[Action, Subjects]>;
export type Subjects = InferSubjects<typeof Article | typeof UserRole> | 'all';
export interface IPolicyHandler {
  handle(ability: AppAbility): boolean;
}
@Injectable()
export class CaslAbilityFactory {
  createForUser(userRole: UserRole) {
    const { can, build } = new AbilityBuilder<AppAbility>(Ability);
    const permissions = get(userRole, 'permissions', []);
    const role = get(userRole, 'role');
    const roles = isArray(role) ? role : [role];
    Object.values(Action).forEach((action) => {
      if (includes(permissions, action) || roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) {
        can(action, 'all');
      }
    });
    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
