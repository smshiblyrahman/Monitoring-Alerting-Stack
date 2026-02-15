import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import logger from './logger/winston.logger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.info(`Application started on port ${port}`);
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📊 Metrics available at: http://localhost:${port}/metrics`);
}

bootstrap();
