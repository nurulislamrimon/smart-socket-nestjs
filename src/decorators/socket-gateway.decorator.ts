import { SetMetadata } from '@nestjs/common';

export const SOCKET_GATEWAY_METADATA = 'socket:gateway';
export const SOCKET_EVENT_METADATA = 'socket:event';

export interface SocketGatewayMetadata {
  namespace: string;
  options?: Record<string, unknown>;
}

export interface SocketEventMetadata {
  event: string;
  method: string | symbol;
}

export function SocketGateway(
  namespace: string,
  options?: Record<string, unknown>,
): ClassDecorator {
  return (target: Function) => {
    SetMetadata(SOCKET_GATEWAY_METADATA, {
      namespace,
      options,
    } as SocketGatewayMetadata)(target);
  };
}

export function SocketEvent(event: string): MethodDecorator {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(SOCKET_EVENT_METADATA, {
      event,
      method: propertyKey,
    })(target, propertyKey, descriptor);
    return descriptor;
  };
}

export function getSocketGatewayMetadata(target: unknown): SocketGatewayMetadata | undefined {
  return Reflect.getMetadata(SOCKET_GATEWAY_METADATA, target as Object);
}

export function getSocketEventMetadata(target: unknown): SocketEventMetadata[] {
  return Reflect.getMetadata(SOCKET_EVENT_METADATA, target as Object) || [];
}
