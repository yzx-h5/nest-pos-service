"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const session = require("express-session");
const express_rate_limit_1 = require("express-rate-limit");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
const configuration_1 = require("./configuration");
const common_error_filter_1 = require("./filters/common-error.filter");
const joi_validation_pipe_1 = require("./pipes/joi-validation.pipe");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.useGlobalPipes(new joi_validation_pipe_1.JoiValidationPipe());
    app.useGlobalFilters(new common_error_filter_1.CommonErrorFilter());
    app.use((0, express_rate_limit_1.default)({
        windowMs: 15 * 60 * 1000,
        max: 1000,
    }));
    app.use(session({
        secret: 'is-secret',
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 1800000 },
    }));
    app.enableCors({
        origin: configuration_1.configuration.corsUrl,
        credentials: true,
    });
    const swagger = new swagger_1.DocumentBuilder()
        .setTitle('nest services')
        .setDescription('clarification')
        .setVersion('0.0.1')
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swagger);
    swagger_1.SwaggerModule.setup('swagger', app, document);
    await app.listen(configuration_1.configuration.port);
}
bootstrap();
//# sourceMappingURL=main.js.map