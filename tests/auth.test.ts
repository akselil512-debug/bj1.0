import { describe, expect, it } from 'vitest';
import { checkPassword, hashPassword, validPassword, validSecret } from '../src/game/auth';
import { newProfile } from '../src/game/progress';
import { exportCode, importCode } from '../src/game/storage';

// Synthetic values only.
describe('sign-in password', () => {
  it('accepts 6 to 64 characters', () => {
    expect(validPassword('12345')).toBe(false);
    expect(validPassword('123456')).toBe(true);
    expect(validPassword('x'.repeat(64))).toBe(true);
    expect(validPassword('x'.repeat(65))).toBe(false);
  });
  it('stores a salted hash, never the password', async () => {
    const a = await hashPassword('hevonen-akku');
    const b = await hashPassword('hevonen-akku');
    expect(validSecret(a)).toBe(true);
    expect(JSON.stringify(a)).not.toContain('hevonen');
    expect(a.hash).not.toBe(b.hash);
    expect((await hashPassword('hevonen-akku', a.salt)).hash).toBe(a.hash);
  });
  it('opens with the right password only', async () => {
    const profile = { ...newProfile('Testaaja', '', 1), secret: await hashPassword('hevonen-akku') };
    expect(await checkPassword(profile, 'hevonen-akku')).toBe(true);
    expect(await checkPassword(profile, 'hevonen-akkU')).toBe(false);
    expect(await checkPassword(profile, '')).toBe(false);
  });
  it('lets an older profile sign in with its three-digit code', async () => {
    const old = newProfile('Vanha', '123', 1);
    expect(await checkPassword(old, '123')).toBe(true);
    expect(await checkPassword(old, '124')).toBe(false);
  });
  it('keeps the hash through a transfer code', async () => {
    const profile = { ...newProfile('Testaaja', '', 1), secret: await hashPassword('hevonen-akku') };
    const back = importCode(exportCode(profile));
    expect(back.ok && back.profile.secret).toEqual(profile.secret);
    expect(back.ok && back.profile.pin).toBe('');
  });
});
