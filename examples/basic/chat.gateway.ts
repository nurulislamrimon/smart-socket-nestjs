import { Injectable } from '@nestjs/common';
import {
  SocketGateway,
  SocketEvent,
  SmartSocketService,
  AuthenticatedSocket,
} from '../../src';

interface ChatMessage {
  id: string;
  text: string;
  room: string;
}

interface JoinRoomPayload {
  room: string;
  username: string;
}

@SocketGateway('chat')
@Injectable()
export class ChatGateway {
  constructor(private readonly socketService: SmartSocketService) {}

  @SocketEvent('message')
  async handleMessage(socket: AuthenticatedSocket, data: ChatMessage) {
    const userId = socket.user?.id || socket.id;
    console.log(`User ${userId} sent message to room ${data.room}: ${data.text}`);

    this.socketService.toRoom(data.room, 'new-message', {
      id: data.id,
      text: data.text,
      userId,
      timestamp: Date.now(),
    });
  }

  @SocketEvent('join-room')
  async handleJoinRoom(socket: AuthenticatedSocket, data: JoinRoomPayload) {
    await this.socketService.joinRoom(socket, data.room);
    
    const userId = socket.user?.id || socket.id;
    console.log(`User ${userId} joined room ${data.room}`);

    socket.emit('joined-room', {
      room: data.room,
      userId,
    });

    this.socketService.toRoom(data.room, 'user-joined', {
      userId,
      username: data.username,
    });
  }

  @SocketEvent('leave-room')
  async handleLeaveRoom(socket: AuthenticatedSocket, data: JoinRoomPayload) {
    await this.socketService.leaveRoom(socket, data.room);
    
    const userId = socket.user?.id || socket.id;
    console.log(`User ${userId} left room ${data.room}`);

    socket.emit('left-room', {
      room: data.room,
      userId,
    });

    this.socketService.toRoom(data.room, 'user-left', {
      userId,
      username: data.username,
    });
  }

  @SocketEvent('typing')
  async handleTyping(socket: AuthenticatedSocket, data: { room: string; isTyping: boolean }) {
    const userId = socket.user?.id || socket.id;
    
    this.socketService.toRoom(data.room, 'user-typing', {
      userId,
      isTyping: data.isTyping,
    });
  }

  @SocketEvent('get-online-users')
  async handleGetOnlineUsers(socket: AuthenticatedSocket, data: { room: string }) {
    const usersInRoom = this.socketService.getSocketsInRoom('chat', data.room);
    socket.emit('online-users', {
      room: data.room,
      count: usersInRoom.length,
    });
  }
}
