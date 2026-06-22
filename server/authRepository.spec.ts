// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createTestDatabase, seedAdminUser } from './db';
import { createSession, deleteSession, findUserByCredentials, getSessionUser } from './authRepository';

describe('authRepository', () => {
  it('finds a user by valid credentials', () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });

    const user = findUserByCredentials(db, 'admin', 'secret123');

    expect(user?.username).toBe('admin');
  });

  it('rejects invalid credentials', () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });

    expect(findUserByCredentials(db, 'admin', 'wrong')).toBeNull();
  });

  it('creates and deletes sessions', () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const user = findUserByCredentials(db, 'admin', 'secret123');

    expect(user).not.toBeNull();

    const session = createSession(db, user?.id ?? '');
    expect(getSessionUser(db, session.token)?.username).toBe('admin');

    deleteSession(db, session.token);
    expect(getSessionUser(db, session.token)).toBeNull();
  });
});
