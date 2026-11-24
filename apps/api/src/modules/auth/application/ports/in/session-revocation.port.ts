export abstract class SessionRevocationPort {
  abstract revokeAllUserSessions(userId: string): Promise<void>;
}
