import { Global, Module } from '@nestjs/common';
import { BranchContextPort } from './application/ports/branch-context.port';
import { MediaStoragePort } from './application/ports/media-storage.port';
import { PasswordHasherPort } from './application/ports/password-hasher.port';
import { DefaultBranchContextAdapter } from './infrastructure/branches/default-branch-context.adapter';
import { HealthController } from './infrastructure/http/health.controller';
import { MediaController } from './infrastructure/http/media.controller';
import { Argon2PasswordHasherAdapter } from './infrastructure/security/argon2-password-hasher.adapter';
import { LocalDiskMediaStorageAdapter } from './infrastructure/storage/local-disk-media-storage.adapter';

@Global()
@Module({
  controllers: [HealthController, MediaController],
  providers: [
    {
      provide: MediaStoragePort,
      useClass: LocalDiskMediaStorageAdapter,
    },
    {
      provide: PasswordHasherPort,
      useClass: Argon2PasswordHasherAdapter,
    },
    {
      provide: BranchContextPort,
      useClass: DefaultBranchContextAdapter,
    },
  ],
  exports: [MediaStoragePort, PasswordHasherPort, BranchContextPort],
})
export class CommonModule {}
