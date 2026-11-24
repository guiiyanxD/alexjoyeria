import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole, USER_ROLES } from '@alex-joyeria/shared-schemas';
import * as crypto from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import {
  AccessTokenPayload,
  TokenServicePort,
} from '../../application/ports/out/token-service.port';

@Injectable()
export class JoseTokenServiceAdapter extends TokenServicePort {
  private readonly accessSecret: Uint8Array;

  constructor(configService: ConfigService) {
    super();
    const rawSecret = configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    if (rawSecret.length < 32) {
      throw new Error('JWT_ACCESS_SECRET debe tener al menos 32 caracteres');
    }
    this.accessSecret = new TextEncoder().encode(rawSecret);
  }

  async signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return new SignJWT({
      role: payload.role,
      tv: payload.tv,
      mcp: payload.mcp,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(this.accessSecret);
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    try {
      const { payload } = await jwtVerify(token, this.accessSecret, {
        algorithms: ['HS256'],
      });
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.role !== 'string' ||
        !USER_ROLES.includes(payload.role as UserRole) ||
        typeof payload.tv !== 'number' ||
        typeof payload.mcp !== 'boolean'
      ) {
        return null;
      }
      return {
        sub: payload.sub,
        role: payload.role as UserRole,
        tv: payload.tv,
        mcp: payload.mcp,
      };
    } catch {
      return null;
    }
  }

  generateOpaqueRefreshToken(): string {
    return crypto.randomBytes(48).toString('base64url');
  }

  hashRefreshToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }
}
