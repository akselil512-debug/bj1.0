// Account passwords. The game has no server, so an account lives on the device only.
// The password itself is never stored: only a salted PBKDF2 hash is kept with the profile.

import type { Profile } from './progress';

export interface Secret {
  salt: string; // hex
  hash: string; // hex
}

export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 64;
export const validPassword = (password: string) => password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;
export const validSecret = (raw: any): raw is Secret =>
  !!raw && typeof raw.salt === 'string' && /^[0-9a-f]{32}$/.test(raw.salt) && typeof raw.hash === 'string' && /^[0-9a-f]{64}$/.test(raw.hash);

const ITERATIONS = 100_000;
const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)));

export async function hashPassword(password: string, saltHex?: string): Promise<Secret> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256);
  return { salt: toHex(salt), hash: toHex(new Uint8Array(bits)) };
}

/** Profiles made before passwords existed have no hash: their three-digit code is their password. */
export async function checkPassword(profile: Pick<Profile, 'pin' | 'secret'>, password: string): Promise<boolean> {
  if (!profile.secret) return profile.pin !== '' && password === profile.pin;
  return (await hashPassword(password, profile.secret.salt)).hash === profile.secret.hash;
}
