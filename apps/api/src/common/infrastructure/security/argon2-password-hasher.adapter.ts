import { Injectable } from '@nestjs/common';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';
import { PasswordHasherPort } from '../../application/ports/password-hasher.port';

@Injectable()
export class Argon2PasswordHasherAdapter extends PasswordHasherPort {
  async hash(plainPassword: string): Promise<string> {
    return argon2Hash(plainPassword, {
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2Verify(passwordHash, plainPassword);
    } catch {
      return false;
    }
  }
}
