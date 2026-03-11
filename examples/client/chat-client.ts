import { io, Socket } from 'socket.io-client';

class ChatClient {
  private socket: Socket;

  constructor(url: string, namespace: string = 'chat') {
    this.socket = io(`${url}/${namespace}`, {
      auth: {
        token: 'your-jwt-token',
      },
      transports: ['websocket'],
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.socket.on('connect', () => {
      console.log('Connected to chat server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from chat server');
    });

    this.socket.on('new-message', (data) => {
      console.log('New message received:', data);
    });

    this.socket.on('joined-room', (data) => {
      console.log('Joined room:', data);
    });

    this.socket.on('user-joined', (data) => {
      console.log('User joined:', data);
    });

    this.socket.on('user-left', (data) => {
      console.log('User left:', data);
    });

    this.socket.on('user-typing', (data) => {
      console.log('User typing:', data);
    });

    this.socket.on('online-users', (data) => {
      console.log('Online users:', data);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error.message);
    });
  }

  joinRoom(room: string, username: string): void {
    this.socket.emit('join-room', { room, username });
  }

  leaveRoom(room: string, username: string): void {
    this.socket.emit('leave-room', { room, username });
  }

  sendMessage(room: string, text: string): void {
    this.socket.emit('message', {
      id: Date.now().toString(),
      text,
      room,
    });
  }

  sendTyping(room: string, isTyping: boolean): void {
    this.socket.emit('typing', { room, isTyping });
  }

  getOnlineUsers(room: string): void {
    this.socket.emit('get-online-users', { room });
  }

  disconnect(): void {
    this.socket.disconnect();
  }
}

const client = new ChatClient('http://localhost:3000', 'chat');

client.joinRoom('room-1', 'John');

setTimeout(() => {
  client.sendMessage('room-1', 'Hello, everyone!');
}, 1000);

setTimeout(() => {
  client.sendTyping('room-1', true);
}, 2000);

setTimeout(() => {
  client.getOnlineUsers('room-1');
}, 3000);
