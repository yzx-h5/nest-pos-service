"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRole = exports.Article = exports.Action = void 0;
var Action;
(function (Action) {
    Action["PRODUCT_FINDALL"] = "PRODUCT>FINDALL";
    Action["PRODUCT_GETBYID"] = "PRODUCT>GETBYID";
    Action["PRODUCT_CREATE"] = "PRODUCT>CREATE";
    Action["PRODUCT_DELETE"] = "PRODUCT>DELETE";
    Action["FILE_UPLOADDOCUMENT"] = "FILE>UPLOADDOCUMENT";
    Action["FILE_GET"] = "FILE>GET";
    Action["FILE_DELETE"] = "FILE>DELETE";
    Action["USER_FINDALL"] = "USER>FINDALL";
    Action["USER_GETBYID"] = "USER>GETBYID";
    Action["USER_CREATE"] = "USER>CREATE";
    Action["USER_ADD_COMPETENCE"] = "USER>ADD_COMPETENCE";
    Action["USER_DELETE_COMPETENCE"] = "USER>DELETE_COMPETENCE";
    Action["USER_DELETE"] = "USER>DELETE";
})(Action = exports.Action || (exports.Action = {}));
class Article {
}
exports.Article = Article;
class UserRole {
}
exports.UserRole = UserRole;
//# sourceMappingURL=index.js.map