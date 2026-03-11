import { Injectable, OnModuleInit, Logger, Optional } from '@nestjs/common';
import { AuthenticatedSocket, SmartSocketUser } from '../interfaces/socket-options.interface';
import * as jwt from 'jsonwebtoken';

export interface JwtPayload {
  sub: string | number;
  [key: string]: unknown;
}

@Injectable()
export class JwtAuthService implements OnModuleInit {
  private readonly logger = new Logger(JwtAuthService.name);
  private secret: string;
  private algorithm: jwt.Algorithm = 'HS256';

  constructor(@Optional() secret?: string, @Optional() algorithm?: jwt.Algorithm) {
    this.secret = secret || 'default-secret-change-in-production';
    if (algorithm) {
      this.algorithm = algorithm;
    }
  }

  onModuleInit() {
    this.logger.log('JwtAuthService initialized');
  }

  setSecret(secret: string): void {
    this.secret = secret;
  }

  setAlgorithm(algorithm: jwt.Algorithm): void {
    this.algorithm = algorithm;
  }

  async validateToken(token: string): Promise<SmartSocketUser | null> {
    try {
      const decoded = jwt.verify(token, this.secret, {
        algorithms: [this.algorithm],
      }) as JwtPayload;

      return {
        id: decoded.sub,
        ...decoded,
      };
    } catch (error) {
      this.logger.debug(`JWT validation failed: ${(error as Error).message}`);
      return null;
    }
  }

  extractTokenFromHandshake(handshake: { headers: Record<string, string | string[]> }): string | null {
    const authHeader = handshake.headers.authorization;
    if (!authHeader) return null;

    if (Array.isArray(authHeader)) {
      return authHeader[0]?.replace('Bearer ', '') || null;
    }

    return authHeader.replace('Bearer ', '') || null;
  }

  async authenticateSocket(socket: AuthenticatedSocket): Promise<boolean> {
    const token = this.extractTokenFromHandshake(socket.handshake);
    if (!token) {
      this.logger.debug(`No token provided for socket ${socket.id}`);
      return false;
    }

    const user = await this.validateToken(token);
    if (!user) {
      this.logger.debug(`Invalid token for socket ${socket.id}`);
      return false;
    }

    socket.user = user;
    return true;
  }

  signToken(payload: object, expiresIn?: string): string {
    return jwt.sign(payload, this.secret, {
      algorithm: this.algorithm,
      expiresIn: expiresIn || '24h',
    });
  }
}
