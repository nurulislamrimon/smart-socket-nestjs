import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { SmartSocketModule } from '../../src/module/smart-socket.module';
import { AuthGateway } from './auth.gateway';

@Module({
  imports: [
    SmartSocketModule.forRoot({
      namespace: '/auth-chat',
      cors: {
        origin: '*',
      },
      jwtSecret: 'your-super-secret-jwt-key',
      jwtAlgorithm: 'HS256',
    }),
  ],
  providers: [AuthGateway],
})
export class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
  console.log('Auth Chat Application is running on: http://localhost:3000');
}
bootstrap();
