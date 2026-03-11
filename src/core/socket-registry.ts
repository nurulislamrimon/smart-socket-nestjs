import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ConnectedUser, AuthenticatedSocket, SocketOptions } from '../interfaces/socket-options.interface';

@Injectable()
export class SocketRegistry implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SocketRegistry.name);
  private server: Server | null = null;
  private readonly connectedUsers: Map<string | number, ConnectedUser> = new Map();
  private readonly socketUserMap: Map<string, string | number> = new Map();
  private readonly namespaceSockets: Map<string, Map<string, Socket>> = new Map();

  onModuleInit() {
    this.logger.log('SocketRegistry initialized');
  }

  onModuleDestroy() {
    this.clearAll();
    this.logger.log('SocketRegistry destroyed');
  }

  setServer(server: Server): void {
    this.server = server;
  }

  getServer(): Server | null {
    return this.server;
  }

  registerSocket(socket: AuthenticatedSocket, namespace: string): void {
    if (!this.namespaceSockets.has(namespace)) {
      this.namespaceSockets.set(namespace, new Map());
    }
    this.namespaceSockets.get(namespace)!.set(socket.id, socket);

    if (socket.user?.id) {
      this.socketUserMap.set(socket.id, socket.user.id);

      if (!this.connectedUsers.has(socket.user.id)) {
        this.connectedUsers.set(socket.user.id, {
          userId: socket.user.id,
          socketIds: [],
          namespaces: [],
          connectedAt: new Date(),
        });
      }

      const user = this.connectedUsers.get(socket.user.id)!;
      if (!user.socketIds.includes(socket.id)) {
        user.socketIds.push(socket.id);
      }
      if (!user.namespaces.includes(namespace)) {
        user.namespaces.push(namespace);
      }
    }

    this.logger.debug(`Socket ${socket.id} registered for namespace ${namespace}`);
  }

  removeSocket(socket: AuthenticatedSocket, namespace: string): void {
    const namespaceSockets = this.namespaceSockets.get(namespace);
    if (namespaceSockets) {
      namespaceSockets.delete(socket.id);
    }

    const userId = this.socketUserMap.get(socket.id);
    if (userId) {
      const user = this.connectedUsers.get(userId);
      if (user) {
        user.socketIds = user.socketIds.filter(id => id !== socket.id);
        user.namespaces = user.namespaces.filter(ns => ns !== namespace);

        if (user.socketIds.length === 0) {
          this.connectedUsers.delete(userId);
        }
      }
      this.socketUserMap.delete(socket.id);
    }

    this.logger.debug(`Socket ${socket.id} removed from namespace ${namespace}`);
  }

  getConnectedUsers(): ConnectedUser[] {
    return Array.from(this.connectedUsers.values());
  }

  isOnline(userId: string | number): boolean {
    return this.connectedUsers.has(userId);
  }

  getUserSocketIds(userId: string | number): string[] {
    const user = this.connectedUsers.get(userId);
    return user?.socketIds || [];
  }

  getSocketsInRoom(namespace: string, room: string): string[] {
    const namespaceSockets = this.namespaceSockets.get(namespace);
    if (!namespaceSockets) return [];

    const socketsInRoom: string[] = [];
    namespaceSockets.forEach((socket) => {
      if (socket.rooms.has(room)) {
        socketsInRoom.push(socket.id);
      }
    });
    return socketsInRoom;
  }

  getNamespace(namespace: string): ReturnType<Server['of']> | null {
    if (!this.server) return null;
    return this.server.of(namespace);
  }

  private clearAll(): void {
    this.connectedUsers.clear();
    this.socketUserMap.clear();
    this.namespaceSockets.clear();
    this.server = null;
  }
}
