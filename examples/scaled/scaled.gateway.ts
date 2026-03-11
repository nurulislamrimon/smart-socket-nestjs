import { Injectable } from '@nestjs/common';
import {
  SocketGateway,
  SocketEvent,
  SmartSocketService,
  AuthenticatedSocket,
} from '../../src';

interface BroadcastEvent {
  event: string;
  data: unknown;
}

@SocketGateway('scaled')
@Injectable()
export class ScaledGateway {
  constructor(private readonly socketService: SmartSocketService) {}

  @SocketEvent('broadcast')
  async handleBroadcast(socket: AuthenticatedSocket, data: BroadcastEvent) {
    console.log(`Broadcasting event: ${data.event}`);

    this.socketService.broadcast(data.event, data.data);
  }

  @SocketEvent('room-broadcast')
  async handleRoomBroadcast(socket: AuthenticatedSocket, data: { room: string; event: string; data: unknown }) {
    console.log(`Broadcasting to room ${data.room}: ${data.event}`);

    this.socketService.toRoom(data.room, data.event, data.data);
  }

  @SocketEvent('user-broadcast')
  async handleUserBroadcast(socket: AuthenticatedSocket, data: { userId: string; event: string; data: unknown }) {
    console.log(`Sending to user ${data.userId}: ${data.event}`);

    this.socketService.toUser(data.userId, data.event, data.data);
  }

  @SocketEvent('get-stats')
  async handleGetStats(socket: AuthenticatedSocket) {
    const users = this.socketService.getConnectedUsers();
    
    socket.emit('stats', {
      totalConnected: users.length,
      namespaces: ['/scaled'],
    });
  }
}
