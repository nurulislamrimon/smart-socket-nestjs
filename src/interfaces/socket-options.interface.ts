import { NestGateway } from '@nestjs/websockets';
import { Type } from '@nestjs/common';
import { ServerOptions, Socket, Adapter } from 'socket.io';
import { RateLimitOptions } from './rate-limit.interface';

export interface SmartSocketUser {
  id: string | number;
  [key: string]: unknown;
}

export interface AuthenticatedSocket extends Socket {
  user?: SmartSocketUser;
}

export interface SocketOptions extends Partial<ServerOptions> {
  namespace?: string;
  enableRateLimiting?: boolean;
  rateLimitOptions?: RateLimitOptions;
  redis?: RedisAdapterOptions;
  jwtSecret?: string;
  jwtAlgorithm?: 'HS256' | 'HS384' | 'HS512' | 'RS256';
}

export interface RedisAdapterOptions {
  host?: string;
  port?: number;
  url?: string;
  password?: string;
  db?: number;
}

export interface SmartSocketModuleOptions {
  namespace: string;
  options?: SocketOptions;
}

export interface SmartSocketModuleAsyncOptions {
  useFactory: (...args: unknown[]) => SocketOptions | Promise<SocketOptions>;
  inject?: unknown[];
  imports?: unknown[];
}

export interface RoomMember {
  socketId: string;
  userId: string | number;
  namespace: string;
}

export interface ConnectedUser {
  userId: string | number;
  socketIds: string[];
  namespaces: string[];
  connectedAt: Date;
}

export interface EmitOptions {
  namespace?: string;
  room?: string;
  userId?: string | number;
  broadcast?: boolean;
}

export interface EventMetadata {
  event: string;
  namespace: string;
  handler: Function;
}

export interface GatewayMetadata {
  namespace: string;
  target: Type<NestGateway>;
  options?: SocketOptions;
}

export interface SocketEventHandler {
  event: string;
  method: (socket: AuthenticatedSocket, ...args: unknown[]) => Promise<void> | void;
}

export interface SmartSocketClientMessage<T = unknown> {
  event: string;
  data: T;
}

export interface SmartSocketServerMessage<T = unknown> {
  event: string;
  data: T;
  timestamp: number;
}

export interface JoinRoomPayload {
  room: string;
  userId: string | number;
}

export interface LeaveRoomPayload {
  room: string;
  userId: string | number;
}

export interface TypedEventHandler<T = unknown> {
  (socket: AuthenticatedSocket, data: T): Promise<void> | void;
}
