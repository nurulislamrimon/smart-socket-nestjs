import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtAuthService } from '../core/jwt-auth.service';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuthMiddleware.name);

  constructor(private readonly jwtAuthService: JwtAuthService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const token = this.extractTokenFromRequest(req);

    if (token) {
      req.headers['x-authenticated-user'] = token;
    }

    next();
  }

  private extractTokenFromRequest(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    return authHeader.replace('Bearer ', '') || null;
  }
}
