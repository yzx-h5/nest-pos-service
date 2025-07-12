import { get, includes } from 'lodash';
import {
  Ability,
  AbilityBuilder,
  ExtractSubjectType,
  InferSubjects,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';

import { Action, Article, UserRole } from '@/domain';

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
    Object.values(Action).forEach((action) => {
      if (includes(permissions, action) || get(userRole, 'role') === 'admin') {
        can(action, 'all');
      }
    });
    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
