import { UserRole } from '@alex-joyeria/shared-schemas';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  tv: number;
  mcp: boolean;
}

export abstract class TokenServicePort {
  abstract signAccessToken(payload: AccessTokenPayload): Promise<string>;
  abstract verifyAccessToken(token: string): Promise<AccessTokenPayload | null>;
  abstract generateOpaqueRefreshToken(): string;
  abstract hashRefreshToken(rawToken: string): string;
}
