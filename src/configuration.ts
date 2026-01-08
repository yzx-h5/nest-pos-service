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
  aiImageReviewerPath: Joi.string(),
  aiImageReviewerToken: Joi.string(),
  eventRegistryApiKey: Joi.string(),
  eventRegistryApiPath: Joi.string().default('/api/v1/article/getArticles'),
  eventRegistrySourceLocationUri: Joi.array().items(Joi.string()),
  eventRegistryIgnoreSourceGroupUri: Joi.string().default('paywall/paywalled_sources'),
  eventRegistryQueueName: Joi.string().default('event-registry-articles'),
  eventRegistryJobType: Joi.string().default('event-registry-articles-upsert'),
  eventRegistryQueueBatchSize: Joi.number().integer().min(1).default(50),
  corsUrl: Joi.string(),
  codeTimeout: Joi.number(),
  cacheKey: Joi.string(),
  emailAuthToken: Joi.string(),
  mongodbHost: Joi.string(),
  mongodbDatabase: Joi.string(),
  mongodbPort: Joi.number(),
  mongodbUsername: Joi.string(),
  mongodbPassword: Joi.string(),
  mongodbMaxPoolSize: Joi.number().default(50),
  mongodbMinPoolSize: Joi.number().default(5),
  mongodbMaxIdleTimeMS: Joi.number().default(30000),
  mongodbServerSelectionTimeoutMS: Joi.number().default(5000),
  mongodbSocketTimeoutMS: Joi.number().default(45000),
  mongodbConnectTimeoutMS: Joi.number().default(10000),
  mongodbBufferCommands: Joi.boolean().default(false),
  mongodbRetryWrites: Joi.boolean().default(true),
  mongodbRetryReads: Joi.boolean().default(true),
  mongodbMonitorCommands: Joi.boolean().default(true),
  mongodbHeartbeatFrequencyMS: Joi.number().default(10000),
  mongodbWriteConcernW: Joi.string().default('majority'),
  mongodbWriteConcernJ: Joi.boolean().default(true),
  mongodbWriteConcernWtimeout: Joi.number().default(5000),
  mongodbReadConcernLevel: Joi.string().default('local'),
  mongodbCompressors: Joi.array().items(Joi.string()).default(['zlib', 'zstd']),
  mongodbZlibCompressionLevel: Joi.number().default(6),
  rateLimitWindowMs: Joi.number().default(15 * 60 * 1000),
  rateLimitMax: Joi.number().default(500),
  rateLimitMessage: Joi.string().default('请求过于频繁，请稍后再试'),
  strictRateLimitWindowMs: Joi.number().default(15 * 60 * 1000),
  strictRateLimitMax: Joi.number().default(50),
  strictRateLimitMessage: Joi.string().default('敏感操作过于频繁，请稍后再试'),
  loginRateLimitWindowMs: Joi.number().default(60 * 60 * 1000),
  loginRateLimitMax: Joi.number().default(10),
  loginRateLimitMessage: Joi.string().default('登录尝试过于频繁，请1小时后再试'),
  sessionMaxAge: Joi.number().default(30 * 60 * 1000),
  sessionName: Joi.string().default('pos.session.id'),
  sessionCookieHttpOnly: Joi.boolean().default(true),
  sessionCookieSecure: Joi.boolean().default(false),
  sessionCookieSameSite: Joi.string().default('strict'),
  sessionRolling: Joi.boolean().default(true),
  corsAllowedMethods: Joi.array().items(Joi.string()).default(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']),
  corsAllowedHeaders: Joi.array().items(Joi.string()).default(['Content-Type', 'Authorization', 'auth-token', 'Authorization-Swagger']),
  corsCredentials: Joi.boolean().default(true),
  bodyParserJsonLimit: Joi.string().default('10mb'),
  swaggerTitle: Joi.string().default('POS Service API'),
  swaggerDescription: Joi.string().default('POS服务API文档'),
  swaggerVersion: Joi.string().default('1.0.0'),
  swaggerPath: Joi.string().default('swagger'),
  trustProxyLevel: Joi.number().default(1),
  jwtKey: Joi.string(),
  tokenTimeout: Joi.string(),
  redisTimeout: Joi.number(),
  redisPrefix: Joi.string(),
  redisHost: Joi.string(),
  redisPort: Joi.number(),
  redisPassword: Joi.string(),
  redisMaxPoolSize: Joi.number().default(10),
  redisMinPoolSize: Joi.number().default(2),
  redisConnectTimeout: Joi.number().default(15000),
  redisCommandTimeout: Joi.number().default(30000),
  redisIdleTimeout: Joi.number().default(300000),
  redisMaxRetries: Joi.number().default(5),
  redisRetryDelay: Joi.number().default(1000),
  redisKeepAlive: Joi.boolean().default(true),
  redisKeepAliveInitialDelay: Joi.number().default(0),
  redisConnectionName: Joi.string().default('pos-service'),
  redisDb: Joi.number().default(0),
  redisEnableOfflineQueue: Joi.boolean().default(false),
  redisLazyConnect: Joi.boolean().default(true),
  redisReadTimeout: Joi.number().default(3000),
  redisWriteTimeout: Joi.number().default(3000),
  initialPassword: Joi.string(),
  secretKey: Joi.string(),
  httpsKeepAlive: Joi.boolean(),
  ossServicePath: Joi.string(),
  ossAuthToken: Joi.string(),
  fileServiceBaseUrl: Joi.string(),
  fileServiceAuthToken: Joi.string(),
  apolloTimeout: Joi.number().default(5000),
  apolloCacheTimeout: Joi.number().default(60000),
  apolloCircuitBreakerTimeout: Joi.number().default(300000),
  apolloMaxRetries: Joi.number().default(3),
  apolloWarningInterval: Joi.number().default(30000),
  apolloFailureThreshold: Joi.number().default(3),
  queueConcurrencyEnabled: Joi.boolean().default(true),
  queueMaxConcurrency: Joi.number().default(5),
  queuePollInterval: Joi.number().default(3000),
  queueTaskTimeout: Joi.number().default(300000),
});

const valid = schema.validate(configuration, { allowUnknown: true });
if (valid.error) {
  Logger.error(`Failed to read configuration file. ${valid.error.message}`);
  exit(1);
}

configuration = valid.value;

export { configuration };
