"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const winston_logger_1 = __importDefault(require("./logger/winston.logger"));
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.enableCors();
    const port = process.env.PORT || 3000;
    await app.listen(port);
    winston_logger_1.default.info(`Application started on port ${port}`);
    console.log(`🚀 Application is running on: http://localhost:${port}`);
    console.log(`📊 Metrics available at: http://localhost:${port}/metrics`);
}
bootstrap();
//# sourceMappingURL=main.js.map