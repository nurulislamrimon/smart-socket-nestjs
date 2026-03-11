import {
  Module,
  Global,
  NestModule,
  MiddlewareConsumer,
  OnModuleInit,
  Logger,
  DynamicModule,
  Provider,
  InjectionToken,
  Type,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { SocketOptions } from '../interfaces/socket-options.interface';
import { SocketRegistry } from '../core/socket-registry';
import { SmartSocketService } from '../services/smart-socket.service';
import { RateLimiterService } from '../core/rate-limiter.service';
import { JwtAuthService } from '../core/jwt-auth.service';
import { SmartSocketRedisAdapter } from '../adapters/redis.adapter';
import { AuthMiddleware } from '../middlewares/auth.middleware';

export const SMART_SOCKET_OPTIONS = 'SMART_SOCKET_OPTIONS';

@Global()
@Module({
  providers: [
    SocketRegistry,
    SmartSocketService,
    {
      provide: SMART_SOCKET_OPTIONS,
      useValue: {},
    },
  ],
  exports: [SocketRegistry, SmartSocketService],
})
export class SmartSocketModule implements NestModule, OnModuleInit {
  private readonly logger = new Logger(SmartSocketModule.name);

  constructor(private readonly moduleRef: ModuleRef) {}

  async onModuleInit() {
    this.logger.log('SmartSocketModule initialized');
  }

  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('*');
  }

  static forRoot(options: SocketOptions): DynamicModule {
    const providers: Provider[] = [
      SocketRegistry,
      SmartSocketService,
      {
        provide: SMART_SOCKET_OPTIONS,
        useValue: options,
      },
    ];

    if (options.enableRateLimiting) {
      providers.push({
        provide: RateLimiterService,
        useFactory: () => new RateLimiterService(options.rateLimitOptions),
      });
    }

    if (options.jwtSecret) {
      providers.push({
        provide: JwtAuthService,
        useFactory: () => new JwtAuthService(options.jwtSecret, options.jwtAlgorithm),
      });
    }

    if (options.redis) {
      providers.push({
        provide: SmartSocketRedisAdapter,
        useFactory: () => new SmartSocketRedisAdapter(options.redis),
      });
    }

    return {
      module: SmartSocketModule,
      providers,
      exports: [SmartSocketService, SocketRegistry],
    };
  }

  static forRootAsync(options: {
    useFactory: (...args: unknown[]) => SocketOptions | Promise<SocketOptions>;
    inject?: (InjectionToken | string)[];
    imports?: (Type<unknown> | DynamicModule | Promise<DynamicModule>)[];
  }): DynamicModule {
    const injectTokens: (InjectionToken | string)[] = options.inject || [];
    const importModules: (Type<unknown> | DynamicModule | Promise<DynamicModule>)[] = options.imports || [];

    const allProviders: Provider[] = [
      SocketRegistry,
      SmartSocketService,
      {
        provide: SMART_SOCKET_OPTIONS,
        useFactory: options.useFactory,
        inject: injectTokens,
      },
      {
        provide: RateLimiterService,
        useFactory: (socketOptions: SocketOptions) => {
          if (socketOptions.enableRateLimiting) {
            return new RateLimiterService(socketOptions.rateLimitOptions);
          }
          return null;
        },
        inject: [SMART_SOCKET_OPTIONS],
      },
      {
        provide: JwtAuthService,
        useFactory: (socketOptions: SocketOptions) => {
          if (socketOptions.jwtSecret) {
            return new JwtAuthService(socketOptions.jwtSecret, socketOptions.jwtAlgorithm);
          }
          return null;
        },
        inject: [SMART_SOCKET_OPTIONS],
      },
      {
        provide: SmartSocketRedisAdapter,
        useFactory: (socketOptions: SocketOptions) => {
          if (socketOptions.redis) {
            return new SmartSocketRedisAdapter(socketOptions.redis);
          }
          return null;
        },
        inject: [SMART_SOCKET_OPTIONS],
      },
    ];

    return {
      module: SmartSocketModule,
      imports: importModules,
      providers: allProviders,
      exports: [SmartSocketService, SocketRegistry],
    };
  }
}
