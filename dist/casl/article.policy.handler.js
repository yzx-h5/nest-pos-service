"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArticlePolicyHandler = void 0;
const domain_1 = require("../domain");
class ArticlePolicyHandler {
    constructor(actionName) {
        this.actionName = actionName;
    }
    handle(ability) {
        return ability.can(this.actionName, domain_1.Article);
    }
}
exports.ArticlePolicyHandler = ArticlePolicyHandler;
//# sourceMappingURL=article.policy.handler.js.map