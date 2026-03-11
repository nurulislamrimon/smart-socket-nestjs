import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { RedisAdapterOptions as AppRedisAdapterOptions } from '../interfaces/socket-options.interface';

@Injectable()
export class SmartSocketRedisAdapter implements OnModuleInit {
  private readonly logger = new Logger(SmartSocketRedisAdapter.name);
  private pubClient: Redis;
  private subClient: Redis;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private adapter: any = null;

  constructor(private readonly options?: AppRedisAdapterOptions) {}

  async onModuleInit() {
    if (!this.options) {
      this.logger.warn('Redis adapter options not provided, skipping Redis adapter setup');
      return;
    }

    await this.initialize();
  }

  async initialize(): Promise<void> {
    try {
      const redisOptions: Record<string, unknown> = {};

      if (this.options?.url) {
        redisOptions.url = this.options.url;
      } else {
        if (this.options?.host) redisOptions.host = this.options.host;
        if (this.options?.port) redisOptions.port = this.options.port;
        if (this.options?.password) redisOptions.password = this.options.password;
        if (this.options?.db) redisOptions.db = this.options.db;
      }

      this.pubClient = new Redis(redisOptions) as Redis;
      this.subClient = new Redis(redisOptions) as Redis;

      this.adapter = createAdapter(this.pubClient, this.subClient);
      this.logger.log('Redis adapter initialized successfully');
    } catch (error) {
      this.logger.error(`Failed to initialize Redis adapter: ${(error as Error).message}`);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getAdapter(): any {
    return this.adapter;
  }

  getPubClient(): Redis | null {
    return this.pubClient || null;
  }

  getSubClient(): Redis | null {
    return this.subClient || null;
  }

  async onModuleDestroy() {
    if (this.pubClient) {
      await this.pubClient.quit();
    }
    if (this.subClient) {
      await this.subClient.quit();
    }
    this.logger.log('Redis adapter disconnected');
  }
}
