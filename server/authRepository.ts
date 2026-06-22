import type { AuthUser } from '../src/domain/cloudStorageMetrics.js';
import type { AppDatabase } from './db.js';
import { createSessionToken, verifyPassword } from './security.js';

export interface SessionResult {
  token: string;
  expiresAt: string;
}

interface UserRow {
  id: string;
  username: string;
  password_salt: string;
  password_hash: string;
}

function mapUser(row: Pick<UserRow, 'id' | 'username'>): AuthUser {
  return {
    id: row.id,
    username: row.username,
  };
}

export function findUserByCredentials(
  db: AppDatabase,
  username: string,
  password: string,
): AuthUser | null {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
    | UserRow
    | undefined;

  if (!row) {
    return null;
  }

  if (!verifyPassword(password, row.password_salt, row.password_hash)) {
    return null;
  }

  return mapUser(row);
}

export function createSession(db: AppDatabase, userId: string): SessionResult {
  const token = createSessionToken();
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + 1000 * 60 * 60 * 24 * 7);

  db.prepare(
    `
      INSERT INTO sessions (token, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `,
  ).run(token, userId, expiresAt.toISOString(), createdAt.toISOString());

  return {
    token,
    expiresAt: expiresAt.toISOString(),
  };
}

export function getSessionUser(db: AppDatabase, token: string | null): AuthUser | null {
  if (!token) {
    return null;
  }

  const row = db
    .prepare(
      `
        SELECT users.id, users.username
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token = ? AND sessions.expires_at > ?
      `,
    )
    .get(token, new Date().toISOString()) as { id: string; username: string } | undefined;

  return row ? mapUser(row) : null;
}

export function deleteSession(db: AppDatabase, token: string | null): void {
  if (!token) {
    return;
  }

  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}
