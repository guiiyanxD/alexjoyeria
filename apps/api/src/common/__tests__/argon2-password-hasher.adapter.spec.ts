import { Argon2PasswordHasherAdapter } from '../infrastructure/security/argon2-password-hasher.adapter';

describe('Argon2PasswordHasherAdapter', () => {
  const hasher = new Argon2PasswordHasherAdapter();

  it('hashes and verifies matching password while rejecting wrong password', async () => {
    const hash = await hasher.hash('Joyeria2026!');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(hasher.verify(hash, 'Joyeria2026!')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'Incorrecta123')).resolves.toBe(false);
  });
});
