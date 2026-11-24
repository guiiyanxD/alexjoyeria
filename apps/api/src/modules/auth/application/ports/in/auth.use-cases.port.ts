import { AuthUserDto, LoginInput } from '@alex-joyeria/shared-schemas';

export interface AuthTokenBundle {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDto;
}

export abstract class LoginUseCasePort {
  abstract execute(input: LoginInput): Promise<AuthTokenBundle>;
}

export abstract class RefreshSessionUseCasePort {
  abstract execute(rawRefreshToken: string): Promise<AuthTokenBundle>;
}

export abstract class LogoutUseCasePort {
  abstract execute(rawRefreshToken?: string): Promise<void>;
}

export abstract class ChangeInitialPasswordUseCasePort {
  abstract execute(
    userId: string,
    newPassword: string,
  ): Promise<AuthTokenBundle>;
}
