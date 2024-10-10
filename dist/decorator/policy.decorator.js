"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Policy = exports.POLICY_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.POLICY_KEY = 'policy';
const Policy = (policy) => (0, common_1.SetMetadata)(exports.POLICY_KEY, policy);
exports.Policy = Policy;
//# sourceMappingURL=policy.decorator.js.map