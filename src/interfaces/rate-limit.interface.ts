export interface RateLimitOptions {
  windowMs?: number;
  maxRequests?: number;
  message?: string;
  statusCode?: number;
  keyGenerator?: (socketId: string, event: string) => string;
}

export interface RateLimitRecord {
  count: number;
  resetTime: number;
}

export interface RateLimiter {
  check(socketId: string, event: string): Promise<boolean>;
  increment(socketId: string, event: string): void;
  reset(socketId: string, event: string): void;
}
