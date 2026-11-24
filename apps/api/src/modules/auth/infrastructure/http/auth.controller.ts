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
  ChangeInitialPasswordUseCasePort,
  LoginUseCasePort,
  LogoutUseCasePort,
  RefreshSessionUseCasePort,
} from '../../application/ports/in/auth.use-cases.port';
import {
  clearAuthSessionCookies,
  setAuthSessionCookies,
} from './auth-cookies.helper';
import { REFRESH_TOKEN_COOKIE } from './jwt-auth.guard';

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
      configService.get<string>('COOKIE_SECURE', 'false') === 'true';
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
    setAuthSessionCookies(res, bundle, this.secureCookies);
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
      setAuthSessionCookies(res, bundle, this.secureCookies);
      return { user: bundle.user };
    } catch (error) {
      clearAuthSessionCookies(res, this.secureCookies);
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
    clearAuthSessionCookies(res, this.secureCookies);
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
    setAuthSessionCookies(res, bundle, this.secureCookies);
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
}
