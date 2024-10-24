import * as path from 'path';
import * as fs from 'fs';
import * as Joi from 'joi';
import { exit } from 'process';
import { Logger } from '@nestjs/common';

import { IConfiguration } from '@/domain';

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
) as IConfiguration;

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
  httpsKeepAlive: Joi.boolean(),
  ossServicePath: Joi.string(),
  ossAuthToken: Joi.string(),
  aiServicePath: Joi.string(),
  aiToken: Joi.string(),
});

const valid = schema.validate(configuration, { allowUnknown: true });
if (valid.error) {
  Logger.error(`Failed to read configuration file. ${valid.error.message}`);
  exit(1);
}

configuration = valid.value;

export { configuration };
