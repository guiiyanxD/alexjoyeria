import { AuthTokenBundle } from './auth.use-cases.port';

export abstract class SessionRevocationPort {
  abstract revokeAllUserSessions(userId: string): Promise<void>;
  abstract rotateAllUserSessions(userId: string): Promise<AuthTokenBundle>;
}
