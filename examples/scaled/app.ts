import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { SmartSocketModule } from '../../src/module/smart-socket.module';
import { ScaledGateway } from './scaled.gateway';

@Module({
  imports: [
    SmartSocketModule.forRoot({
      namespace: '/scaled',
      cors: {
        origin: '*',
      },
      redis: {
        host: 'localhost',
        port: 6379,
        password: 'redis-password',
        db: 0,
      },
    }),
  ],
  providers: [ScaledGateway],
})
export class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log('Scaled Application is running on: http://localhost:3000');
  console.log('Using Redis adapter for horizontal scaling');
}
bootstrap();
