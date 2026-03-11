import { Injectable, Inject, Logger, OnModuleInit, Optional } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { SocketRegistry } from '../core/socket-registry';
import {
  EmitOptions,
  ConnectedUser,
  SmartSocketUser,
  AuthenticatedSocket,
} from '../interfaces/socket-options.interface';

@Injectable()
export class SmartSocketService implements OnModuleInit {
  private readonly logger = new Logger(SmartSocketService.name);
  private defaultNamespace: string = '/';

  constructor(
    private readonly registry: SocketRegistry,
    @Optional() @Inject('SMART_SOCKET_OPTIONS') private readonly options?: { defaultNamespace?: string },
  ) {
    if (options?.defaultNamespace) {
      this.defaultNamespace = options.defaultNamespace;
    }
  }

  onModuleInit() {
    this.logger.log('SmartSocketService initialized');
  }

  setDefaultNamespace(namespace: string): void {
    this.defaultNamespace = namespace;
  }

  emit<T = unknown>(event: string, data: T, options?: EmitOptions): void {
    const namespace = options?.namespace || this.defaultNamespace;
    const server = this.registry.getServer();

    if (!server) {
      this.logger.error('Server not initialized');
      return;
    }

    const namespaceServer = server.of(namespace);

    if (options?.room) {
      namespaceServer.to(options.room).emit(event, data);
      this.logger.debug(`Emitted ${event} to room ${options.room}`);
    } else if (options?.userId) {
      this.toUser(options.userId, event, data, namespace);
    } else if (options?.broadcast) {
      namespaceServer.emit(event, data);
    } else {
      namespaceServer.emit(event, data);
    }
  }

  toUser<T = unknown>(userId: string | number, event: string, data: T, namespace?: string): void {
    const ns = namespace || this.defaultNamespace;
    const socketIds = this.registry.getUserSocketIds(userId);

    if (socketIds.length === 0) {
      this.logger.debug(`User ${userId} not connected`);
      return;
    }

    const server = this.registry.getServer();
    if (!server) return;

    const namespaceServer = server.of(ns);
    socketIds.forEach(socketId => {
      namespaceServer.to(socketId).emit(event, data);
    });

    this.logger.debug(`Emitted ${event} to user ${userId}`);
  }

  toRoom<T = unknown>(room: string, event: string, data: T, namespace?: string): void {
    const ns = namespace || this.defaultNamespace;
    const server = this.registry.getServer();

    if (!server) return;

    server.of(ns).to(room).emit(event, data);
    this.logger.debug(`Emitted ${event} to room ${room}`);
  }

  broadcast<T = unknown>(event: string, data: T, namespace?: string): void {
    this.emit(event, data, {
      namespace,
      broadcast: true,
    });
  }

  async joinRoom(socket: AuthenticatedSocket, room: string): Promise<void> {
    await socket.join(room);
    this.logger.debug(`Socket ${socket.id} joined room ${room}`);
  }

  async leaveRoom(socket: AuthenticatedSocket, room: string): Promise<void> {
    await socket.leave(room);
    this.logger.debug(`Socket ${socket.id} left room ${room}`);
  }

  async joinUser(userId: string | number, room: string, namespace?: string): Promise<void> {
    const socketIds = this.registry.getUserSocketIds(userId);
    const ns = namespace || this.defaultNamespace;
    const server = this.registry.getServer();

    if (!server) return;

    const namespaceServer = server.of(ns);
    socketIds.forEach(socketId => {
      namespaceServer.sockets.get(socketId)?.join(room);
    });

    this.logger.debug(`User ${userId} joined room ${room}`);
  }

  async leaveUser(userId: string | number, room: string, namespace?: string): Promise<void> {
    const socketIds = this.registry.getUserSocketIds(userId);
    const ns = namespace || this.defaultNamespace;
    const server = this.registry.getServer();

    if (!server) return;

    const namespaceServer = server.of(ns);
    socketIds.forEach(socketId => {
      namespaceServer.sockets.get(socketId)?.leave(room);
    });

    this.logger.debug(`User ${userId} left room ${room}`);
  }

  getConnectedUsers(): ConnectedUser[] {
    return this.registry.getConnectedUsers();
  }

  isOnline(userId: string | number): boolean {
    return this.registry.isOnline(userId);
  }

  getUserSocketIds(userId: string | number): string[] {
    return this.registry.getUserSocketIds(userId);
  }

  getSocketsInRoom(namespace: string, room: string): string[] {
    return this.registry.getSocketsInRoom(namespace, room);
  }

  getServer(): Server | null {
    return this.registry.getServer();
  }

  getNamespace(namespace: string): ReturnType<Server['of']> | null {
    return this.registry.getNamespace(namespace);
  }
}
