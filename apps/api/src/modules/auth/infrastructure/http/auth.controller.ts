import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import {
  AuthUserDto,
  ChangeInitialPasswordInput,
  changeInitialPasswordSchema,
  LoginInput,
  loginSchema,
} from '@alex-joyeria/shared-schemas';
import { Request, Response } from 'express';
import {
  AllowPendingPasswordChange,
  AuthenticatedUser,
  CurrentUser,
  Public,
} from '../../../../common/infrastructure/http/auth-decorators';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  AuthTokenBundle,
  ChangeInitialPasswordUseCasePort,
  LoginUseCasePort,
  LogoutUseCasePort,
  RefreshSessionUseCasePort,
} from '../../application/ports/in/auth.use-cases.port';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from './jwt-auth.guard';

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly loginUseCase: LoginUseCasePort,
    private readonly refreshUseCase: RefreshSessionUseCasePort,
    private readonly logoutUseCase: LogoutUseCasePort,
    private readonly changeInitialPasswordUseCase: ChangeInitialPasswordUseCasePort,
    configService: ConfigService,
  ) {
    this.secureCookies =
      configService.get<string>('COOKIE_SECURE', 'false') === 'true' ||
      configService.get<string>('NODE_ENV') === 'production';
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) input: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUserDto }> {
    const bundle = await this.loginUseCase.execute(input);
    this.setSessionCookies(res, bundle);
    return { user: bundle.user };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUserDto }> {
    const cookies = req.cookies as Record<string, string | undefined>;
    const rawRefreshToken = cookies?.[REFRESH_TOKEN_COOKIE] ?? '';
    try {
      const bundle = await this.refreshUseCase.execute(rawRefreshToken);
      this.setSessionCookies(res, bundle);
      return { user: bundle.user };
    } catch (error) {
      this.clearSessionCookies(res);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ loggedOut: true }> {
    const cookies = req.cookies as Record<string, string | undefined>;
    const rawRefreshToken = cookies?.[REFRESH_TOKEN_COOKIE];
    await this.logoutUseCase.execute(rawRefreshToken);
    this.clearSessionCookies(res);
    return { loggedOut: true };
  }

  @AllowPendingPasswordChange()
  @Post('change-initial-password')
  @HttpCode(HttpStatus.OK)
  async changeInitialPassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(changeInitialPasswordSchema))
    input: ChangeInitialPasswordInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUserDto }> {
    const bundle = await this.changeInitialPasswordUseCase.execute(
      user.id,
      input.newPassword,
    );
    this.setSessionCookies(res, bundle);
    return { user: bundle.user };
  }

  @AllowPendingPasswordChange()
  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser): { user: AuthUserDto } {
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        avatarPath: user.avatarPath,
        role: user.role,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  private setSessionCookies(res: Response, bundle: AuthTokenBundle): void {
    res.cookie(ACCESS_TOKEN_COOKIE, bundle.accessToken, {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/',
      maxAge: ACCESS_MAX_AGE_MS,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, bundle.refreshToken, {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'strict',
      path: '/api/v1/auth',
      maxAge: REFRESH_MAX_AGE_MS,
    });
  }

  private clearSessionCookies(res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/',
    });

    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'strict',
      path: '/api/v1/auth',
    });
  }
}
