import * as path from 'path';
import * as fs from 'fs';
import * as Joi from 'joi';
import { exit } from 'process';
import { Logger } from '@nestjs/common';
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

const file = path.join(
  __dirname,
  `config/config.${process.env.NODE_ENV || 'development'}.json`,
);

let configuration = JSON.parse(
  fs.readFileSync(file, 'utf-8'),
);

const schema = Joi.object({
  port: Joi.number().default(3000),
  swagger: Joi.boolean().default(true),
  apiTimeout: Joi.number(),
  aiServicePath: Joi.string(),
  aiToken: Joi.string(),
  corsUrl: Joi.string(),
  codeTimeout: Joi.number(),
  cacheKey: Joi.string(),
  emailAuthToken: Joi.string(),
  mongodbHost: Joi.string(),
  mongodbDatabase: Joi.string(),
  mongodbPort: Joi.number(),
  mongodbUsername: Joi.string(),
  mongodbPassword: Joi.string(),
  jwtKey: Joi.string(),
  tokenTimeout: Joi.string(),
  redisTimeout: Joi.number(),
  redisPrefix: Joi.string(),
  redisHost: Joi.string(),
  redisPort: Joi.number(),
  redisPassword: Joi.string(),
  initialPassword: Joi.string(),
  secretKey: Joi.string(),
  httpsKeepAlive: Joi.boolean(),
  ossServicePath: Joi.string(),
  ossAuthToken: Joi.string(),
  apolloTimeout: Joi.number().default(5000),
  apolloCacheTimeout: Joi.number().default(60000),
  apolloCircuitBreakerTimeout: Joi.number().default(300000),
  apolloMaxRetries: Joi.number().default(3),
  apolloWarningInterval: Joi.number().default(30000),
  apolloFailureThreshold: Joi.number().default(3),
});

const valid = schema.validate(configuration, { allowUnknown: true });
if (valid.error) {
  Logger.error(`Failed to read configuration file. ${valid.error.message}`);
  exit(1);
}

configuration = valid.value;

export { configuration };
