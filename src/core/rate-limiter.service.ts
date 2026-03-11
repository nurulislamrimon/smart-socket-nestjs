import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { RateLimitOptions, RateLimitRecord } from '../interfaces/rate-limit.interface';

@Injectable()
export class RateLimiterService implements OnModuleDestroy {
  private readonly logger = new Logger(RateLimiterService.name);
  private readonly records: Map<string, RateLimitRecord> = new Map();
  private readonly options: Required<RateLimitOptions>;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(options: RateLimitOptions = {}) {
    this.options = {
      windowMs: options.windowMs ?? 60000,
      maxRequests: options.maxRequests ?? 100,
      message: options.message ?? 'Too many requests',
      statusCode: options.statusCode ?? 429,
      keyGenerator: options.keyGenerator ?? ((socketId, event) => `${socketId}:${event}`),
    };

    this.cleanupInterval = setInterval(() => this.cleanup(), this.options.windowMs);
    this.logger.log('RateLimiterService initialized');
  }

  async check(socketId: string, event: string): Promise<boolean> {
    const key = this.options.keyGenerator(socketId, event);
    const record = this.records.get(key);

    if (!record) {
      this.increment(socketId, event);
      return true;
    }

    if (Date.now() > record.resetTime) {
      this.reset(socketId, event);
      return true;
    }

    return record.count < this.options.maxRequests;
  }

  increment(socketId: string, event: string): void {
    const key = this.options.keyGenerator(socketId, event);
    const now = Date.now();

    const record = this.records.get(key);
    if (record) {
      record.count++;
    } else {
      this.records.set(key, {
        count: 1,
        resetTime: now + this.options.windowMs,
      });
    }
  }

  reset(socketId: string, event: string): void {
    const key = this.options.keyGenerator(socketId, event);
    this.records.delete(key);
  }

  getMessage(): string {
    return this.options.message;
  }

  getStatusCode(): number {
    return this.options.statusCode;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.records.entries()) {
      if (now > record.resetTime) {
        this.records.delete(key);
      }
    }
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.records.clear();
  }
}
