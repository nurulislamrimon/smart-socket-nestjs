import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  SocketGateway,
  SocketEvent,
  SmartSocketService,
  AuthenticatedSocket,
} from '../../src';

interface PrivateMessage {
  toUserId: string;
  text: string;
}

@SocketGateway('auth-chat')
@Injectable()
export class AuthGateway {
  constructor(private readonly socketService: SmartSocketService) {}

  @SocketEvent('private-message')
  async handlePrivateMessage(socket: AuthenticatedSocket, data: PrivateMessage) {
    if (!socket.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const fromUserId = socket.user.id;
    console.log(`Private message from ${fromUserId} to ${data.toUserId}: ${data.text}`);

    this.socketService.toUser(data.toUserId, 'new-private-message', {
      fromUserId,
      text: data.text,
      timestamp: Date.now(),
    });

    socket.emit('message-sent', {
      toUserId: data.toUserId,
      text: data.text,
    });
  }

  @SocketEvent('get-profile')
  async handleGetProfile(socket: AuthenticatedSocket) {
    if (!socket.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    socket.emit('profile', {
      userId: socket.user.id,
      ...socket.user,
    });
  }

  @SocketEvent('get-contacts')
  async handleGetContacts(socket: AuthenticatedSocket) {
    if (!socket.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    const connectedUsers = this.socketService.getConnectedUsers();
    const contacts = connectedUsers
      .filter(u => u.userId !== socket.user?.id)
      .map(u => ({
        userId: u.userId,
        isOnline: true,
      }));

    socket.emit('contacts', contacts);
  }
}
