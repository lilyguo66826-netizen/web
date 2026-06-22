import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'crypto';

const PASSWORD_HASH_ITERATIONS = 120000;
const PASSWORD_KEY_LENGTH = 32;
const PASSWORD_DIGEST = 'sha256';
const SESSION_TOKEN_BYTES = 32;

export interface ParsedCookie {
  name: string;
  value: string;
}

export interface PasswordHash {
  salt: string;
  hash: string;
}

export function createId(prefix: string): string {
  return `${prefix}_${randomBytes(16).toString('hex')}`;
}

export function createSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString('hex');
}

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')): PasswordHash {
  const hash = pbkdf2Sync(password, salt, PASSWORD_HASH_ITERATIONS, PASSWORD_KEY_LENGTH, PASSWORD_DIGEST);

  return {
    salt,
    hash: hash.toString('hex'),
  };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actualHash = Buffer.from(hashPassword(password, salt).hash, 'hex');
  const expectedHashBuffer = Buffer.from(expectedHash, 'hex');

  if (actualHash.length !== expectedHashBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualHash, expectedHashBuffer);
}

export function parseCookieHeader(cookieHeader: string | undefined): ParsedCookie[] {
  if (!cookieHeader) {
    return [];
  }

  return cookieHeader
    .split(';')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      const separatorIndex = entry.indexOf('=');

      if (separatorIndex === -1) {
        return {
          name: entry,
          value: '',
        };
      }

      return {
        name: entry.slice(0, separatorIndex),
        value: decodeURIComponent(entry.slice(separatorIndex + 1)),
      };
    });
}

export function getCookieValue(cookieHeader: string | undefined, name: string): string | null {
  return parseCookieHeader(cookieHeader).find((cookie) => cookie.name === name)?.value ?? null;
}
