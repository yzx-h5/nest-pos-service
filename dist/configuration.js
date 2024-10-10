"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configuration = void 0;
const path = require("path");
const fs = require("fs");
const Joi = require("joi");
const process_1 = require("process");
const common_1 = require("@nestjs/common");
const sourceDir = path.join(__dirname, 'config').replace('dist', 'src');
const destDir = path.join(__dirname, 'config');
if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
}
const files = fs.readdirSync(sourceDir);
const jsonFiles = files.filter((file) => path.extname(file) === '.json');
jsonFiles.forEach((file) => {
    const sourcePath = path.join(sourceDir, file);
    const destPath = path.join(destDir, file);
    fs.copyFileSync(sourcePath, destPath);
});
const file = path.join(__dirname, `config/config.${process.env.NODE_ENV || 'development'}.json`);
let configuration = JSON.parse(fs.readFileSync(file, 'utf-8'));
exports.configuration = configuration;
const schema = Joi.object({
    port: Joi.number().default(3000),
    swagger: Joi.boolean().default(true),
    apiTimeout: Joi.number(),
    mongodbHost: Joi.string(),
    mongodbDatabase: Joi.string(),
    mongodbPort: Joi.number(),
    mongodbUsername: Joi.string(),
    mongodbPassword: Joi.string(),
    corsUrl: Joi.string(),
    jwtKey: Joi.string(),
    tokenTimeout: Joi.string(),
    redisTimeout: Joi.number(),
    codeTimeout: Joi.number(),
    redisPrefix: Joi.string(),
    redisHost: Joi.string(),
    redisPort: Joi.number(),
    redisPassword: Joi.string(),
    initialPassword: Joi.string(),
    secretKey: Joi.string(),
    emailAuthToken: Joi.string(),
    httpsKeepAlive: Joi.boolean()
});
const valid = schema.validate(configuration, { allowUnknown: true });
if (valid.error) {
    common_1.Logger.error(`Failed to read configuration file. ${valid.error.message}`);
    (0, process_1.exit)(1);
}
exports.configuration = configuration = valid.value;
//# sourceMappingURL=configuration.js.map