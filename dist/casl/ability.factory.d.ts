import { Ability, InferSubjects } from '@casl/ability';
import { Action, Article, UserRole } from '@/domain';
export type AppAbility = Ability<[Action, Subjects]>;
export type Subjects = InferSubjects<typeof Article | typeof UserRole> | 'all';
export interface IPolicyHandler {
    handle(ability: AppAbility): boolean;
}
export declare class CaslAbilityFactory {
    createForUser(userRole: UserRole): AppAbility;
}
