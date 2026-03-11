import { SetMetadata } from '@nestjs/common';
import { TypedEventHandler } from '../interfaces/socket-options.interface';

export const SOCKET_EVENT_METADATA = 'socket:event';

export interface SocketEventMetadata {
  event: string;
  handler: TypedEventHandler;
}

export function SocketEvent(event: string): MethodDecorator {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(SOCKET_EVENT_METADATA, {
      event,
      handler: descriptor.value,
    })(target, propertyKey, descriptor);
    return descriptor;
  };
}

export function getSocketEventMetadata(
  target: unknown,
): SocketEventMetadata[] {
  return Reflect.getMetadata(SOCKET_EVENT_METADATA, target) || [];
}
