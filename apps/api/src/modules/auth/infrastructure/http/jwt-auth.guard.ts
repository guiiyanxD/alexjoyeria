import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import {
  ForbiddenDomainException,
  UnauthorizedDomainException,
} from '../../../../common/domain/domain.exception';
import {
  ALLOW_PENDING_PASSWORD_KEY,
  AuthenticatedUser,
  IS_PUBLIC_KEY,
} from '../../../../common/infrastructure/http/auth-decorators';
import { AuthUserReaderPort } from '../../application/ports/out/auth-user-reader.port';
import { TokenServicePort } from '../../application/ports/out/token-service.port';
import { clearAuthSessionCookies } from './auth-cookies.helper';

export const ACCESS_TOKEN_COOKIE = 'aj_access_token';
export const REFRESH_TOKEN_COOKIE = 'aj_refresh_token';

interface RequestWithAuth extends Request {
  cookies: Record<string, string | undefined>;
  user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly secureCookies: boolean;

  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenServicePort,
    private readonly authUserReader: AuthUserReaderPort,
    @Optional() configService?: ConfigService,
  ) {
    this.secureCookies =
      configService?.get<string>('COOKIE_SECURE', 'false') === 'true';
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedDomainException(
        'Autenticación requerida',
        'ACCESS_TOKEN_MISSING',
      );
    }

    const payload = await this.tokenService.verifyAccessToken(token);
    if (!payload) {
      throw new UnauthorizedDomainException(
        'Token de acceso inválido o expirado',
        'INVALID_ACCESS_TOKEN',
      );
    }

    const clearRevokedCookies = (): void => {
      clearAuthSessionCookies(
        context.switchToHttp().getResponse<Response>(),
        this.secureCookies,
      );
    };

    const user = await this.authUserReader.findById(payload.sub);
    if (!user || !user.isActive) {
      clearRevokedCookies();
      throw new UnauthorizedDomainException(
        'Tu cuenta se encuentra desactivada. Contacta al administrador.',
        'USER_INACTIVE',
      );
    }

    if (user.tokenVersion !== payload.tv) {
      clearRevokedCookies();
      throw new UnauthorizedDomainException(
        'Tu sesión fue revocada. Inicia sesión nuevamente.',
        'SESSION_REVOKED',
      );
    }

    const allowPendingPassword =
      this.reflector.getAllAndOverride<boolean>(ALLOW_PENDING_PASSWORD_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if (user.mustChangePassword && !allowPendingPassword) {
      throw new ForbiddenDomainException(
        'Debes actualizar tu contraseña inicial antes de continuar',
        'PASSWORD_CHANGE_REQUIRED',
      );
    }

    request.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarPath: user.avatarPath,
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      tokenVersion: user.tokenVersion,
    };

    return true;
  }

  private extractToken(request: RequestWithAuth): string | null {
    const cookieToken = request.cookies?.[ACCESS_TOKEN_COOKIE];
    if (typeof cookieToken === 'string' && cookieToken.length > 0) {
      return cookieToken;
    }
    const authHeader = request.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    return null;
  }
}
