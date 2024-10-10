import { AppAbility, IPolicyHandler } from '@/casl/ability.factory';
import { Action } from '@/domain';
export declare class ArticlePolicyHandler implements IPolicyHandler {
    actionName: Action;
    constructor(actionName: Action);
    handle(ability: AppAbility): boolean;
}
