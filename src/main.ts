import * as session from 'express-session';
import rateLimit from 'express-rate-limit';
import * as bodyParser from 'body-parser';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { configuration } from './configuration';
import { CommonErrorFilter } from './filters/common-error.filter';
import { JoiValidationPipe } from './pipes/joi-validation.pipe';

async function bootstrap () {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalPipes(new JoiValidationPipe());
  app.useGlobalFilters(new CommonErrorFilter());
  app.use(bodyParser.json({ limit: '10mb' }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 1000,
    }),
  );
  app.use(
    session({
      secret: 'is-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 1800000 },
    }),
  );

  app.enableCors({
    origin: configuration.corsUrl,
    credentials: true,
  });


  const swagger = new DocumentBuilder()
    .setTitle('nest services')
    .setDescription('clarification')
    .setVersion('0.0.1')
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup('swagger', app, document);
  await app.listen(configuration.port);
}

bootstrap();
