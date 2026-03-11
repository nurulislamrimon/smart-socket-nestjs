import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Server, Adapter } from 'socket.io';
import { createAdapter, RedisAdapter, RedisAdapterOptions } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'ioredis';
import { RedisAdapterOptions as AppRedisAdapterOptions } from '../interfaces/socket-options.interface';

@Injectable()
export class SmartSocketRedisAdapter implements OnModuleInit {
  private readonly logger = new Logger(SmartSocketRedisAdapter.name);
  private pubClient: RedisClientType;
  private subClient: RedisClientType;
  private adapter: RedisAdapter | null = null;

  constructor(private readonly options?: AppRedisAdapterOptions) {}

  async onModuleInit() {
    if (!this.options) {
      this.logger.warn('Redis adapter options not provided, skipping Redis adapter setup');
      return;
    }

    await this.initialize();
  }

  async initialize(): Promise<RedisAdapter | null> {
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

      this.pubClient = createClient(redisOptions) as RedisClientType;
      this.subClient = createClient(redisOptions) as RedisClientType;

      await Promise.all([this.pubClient.connect(), this.subClient.connect()]);

      const adapterOptions: RedisAdapterOptions = {
        pubClient: this.pubClient,
        subClient: this.subClient,
      };

      this.adapter = createAdapter(adapterOptions);
      this.logger.log('Redis adapter initialized successfully');

      return this.adapter;
    } catch (error) {
      this.logger.error(`Failed to initialize Redis adapter as Error).message: ${(error}`);
      return null;
    }
  }

  getAdapter(): Adapter | null {
    return this.adapter;
  }

  getPubClient(): RedisClientType | null {
    return this.pubClient || null;
  }

  getSubClient(): RedisClientType | null {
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
