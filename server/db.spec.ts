// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createTestDatabase, seedAdminUser } from './db';
import { verifyPassword } from './security';

describe('database schema', () => {
  it('creates required tables', () => {
    const db = createTestDatabase();
    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as Array<{ name: string }>;

    expect(rows.map((row) => row.name)).toEqual([
      'record_versions',
      'records',
      'sessions',
      'users',
    ]);
  });

  it('seeds the configured admin user once', () => {
    const db = createTestDatabase();

    seedAdminUser(db, {
      username: 'admin',
      password: 'secret123',
    });
    seedAdminUser(db, {
      username: 'admin',
      password: 'secret123',
    });

    const rows = db.prepare('SELECT * FROM users').all() as Array<{
      username: string;
      password_salt: string;
      password_hash: string;
    }>;

    expect(rows).toHaveLength(1);
    expect(rows[0].username).toBe('admin');
    expect(verifyPassword('secret123', rows[0].password_salt, rows[0].password_hash)).toBe(true);
  });
});
