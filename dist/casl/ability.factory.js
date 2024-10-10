"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CaslAbilityFactory = void 0;
const ability_1 = require("@casl/ability");
const common_1 = require("@nestjs/common");
const lodash_1 = require("lodash");
const domain_1 = require("../domain");
let CaslAbilityFactory = class CaslAbilityFactory {
    createForUser(userRole) {
        const { can, build } = new ability_1.AbilityBuilder(ability_1.Ability);
        const role = (0, lodash_1.get)(userRole, 'role');
        const uiSecItemList = (0, lodash_1.get)(userRole, 'uiSecItemList', []);
        Object.values(domain_1.Action).forEach((action) => {
            if ((0, lodash_1.includes)(uiSecItemList, action) || role === 'admin') {
                can(action, 'all');
            }
        });
        return build({
            detectSubjectType: (item) => item.constructor,
        });
    }
};
CaslAbilityFactory = __decorate([
    (0, common_1.Injectable)()
], CaslAbilityFactory);
exports.CaslAbilityFactory = CaslAbilityFactory;
//# sourceMappingURL=ability.factory.js.map