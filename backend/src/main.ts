import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Every route starts with /api
  app.setGlobalPrefix('api');
  // Checks every request body against its DTO (400 if invalid):
  // whitelist removes fields the DTO does not declare, forbidNonWhitelisted rejects them,
  // transform turns the JSON into a real DTO instance.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
