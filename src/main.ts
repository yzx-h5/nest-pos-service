import * as bodyParser from 'body-parser';
import * as session from 'express-session';
import rateLimit from 'express-rate-limit';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';

import { AppModule } from './app.module';
import { configuration } from './configuration';
import { CommonErrorFilter } from './filters/common-error.filter';
import { JoiValidationPipe } from './pipes/joi-validation.pipe';

async function bootstrap () {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalPipes(new JoiValidationPipe());
  app.useGlobalFilters(new CommonErrorFilter());
  app.use(bodyParser.json({ limit: configuration.bodyParserJsonLimit }));
  
  // 全局限流 - 基础防护
  app.use(
    rateLimit({
      windowMs: configuration.rateLimitWindowMs,
      max: configuration.rateLimitMax,
      message: {
        statusCode: 429,
        message: configuration.rateLimitMessage
      },
      standardHeaders: true,         // 返回限流信息在 `RateLimit-*` 头中
      legacyHeaders: false,          // 禁用 `X-RateLimit-*` 头
      skip: (req) => {
        // 跳过健康检查和静态资源
        return req.path === '/health' || req.path.startsWith('/static/');
      }
    }),
  );

  // 严格限流 - 针对敏感操作
  const strictRateLimit = rateLimit({
    windowMs: configuration.strictRateLimitWindowMs,
    max: configuration.strictRateLimitMax,
    message: {
      statusCode: 429,
      message: configuration.strictRateLimitMessage
    },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // 登录限流 - 防止暴力破解
  const loginRateLimit = rateLimit({
    windowMs: configuration.loginRateLimitWindowMs,
    max: configuration.loginRateLimitMax,
    message: {
      statusCode: 429,
      message: configuration.loginRateLimitMessage
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,   // 成功的请求不计入限制
  });

  // 应用不同的限流策略
  app.use('/auth/login', loginRateLimit);
  app.use('/auth/register', loginRateLimit);
  app.use('/auth/retrievePassword', strictRateLimit);
  app.use('/auth/sendEmail', strictRateLimit);

  // 会话配置优化
  app.use(
    session({
      secret: configuration.secretKey || 'default-secret',
      resave: false,
      saveUninitialized: false,
      name: configuration.sessionName,
      cookie: { 
        maxAge: configuration.sessionMaxAge,
        httpOnly: configuration.sessionCookieHttpOnly,
        secure: configuration.sessionCookieSecure,
        sameSite: configuration.sessionCookieSameSite as 'strict' | 'lax' | 'none'
      },
      rolling: configuration.sessionRolling,
    }),
  );

  // CORS配置优化
  app.enableCors({
    origin: configuration.corsUrl,
    credentials: configuration.corsCredentials,
    optionsSuccessStatus: 200,      // 支持旧版浏览器
    methods: configuration.corsAllowedMethods,
    allowedHeaders: configuration.corsAllowedHeaders,
  });

  // Swagger文档配置
  const swagger = new DocumentBuilder()
    .setTitle(configuration.swaggerTitle)
    .setDescription(configuration.swaggerDescription)
    .setVersion(configuration.swaggerVersion)
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: '输入JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup(configuration.swaggerPath, app, document);

  // 设置信任代理（用于获取真实IP）
  app.set('trust proxy', configuration.trustProxyLevel);

  await app.listen(configuration.port);
  
  // 使用Logger记录启动信息
  logger.log(`API文档地址: http://localhost:${configuration.port}/${configuration.swaggerPath}`);
  logger.log(`健康检查地址: http://localhost:${configuration.port}/health`);
}

bootstrap();
