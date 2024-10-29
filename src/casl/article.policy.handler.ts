
import { Action, Article } from '@/domain';
import { AppAbility, IPolicyHandler } from '@/casl/ability.factory';

export class ArticlePolicyHandler implements IPolicyHandler {
  public actionName: Action;
  constructor(actionName: Action) {
    this.actionName = actionName;
  }
  handle(ability: AppAbility) {
    return ability.can(this.actionName, Article);
  }
}
