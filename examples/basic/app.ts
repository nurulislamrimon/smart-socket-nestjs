import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SmartSocketModule } from '../src/module/smart-socket.module';
import { ChatGateway } from './chat.gateway';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    SmartSocketModule.forRoot({
      namespace: '/chat',
      cors: {
        origin: '*',
      },
      enableRateLimiting: true,
      rateLimitOptions: {
        windowMs: 60000,
        maxRequests: 100,
      },
    }),
  ],
  providers: [ChatGateway],
})
export class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log('Application is running on: http://localhost:3000');
}
bootstrap();
