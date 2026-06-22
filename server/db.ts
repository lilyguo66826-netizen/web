import { mkdirSync } from 'fs';
import Database from 'better-sqlite3';
import { dirname, resolve } from 'path';
import { createId, hashPassword } from './security.js';

export type AppDatabase = Database.Database;

export interface AdminSeedInput {
  username: string;
  password: string;
}

export function migrateDatabase(db: AppDatabase): void {
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      latest_version_id TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS record_versions (
      id TEXT PRIMARY KEY,
      record_id TEXT NOT NULL,
      version_number INTEGER NOT NULL,
      name TEXT NOT NULL,
      region TEXT NOT NULL,
      device_target_sales REAL NOT NULL,
      paid_device_count REAL NOT NULL,
      device_survival_rate REAL NOT NULL,
      cloud_price REAL NOT NULL,
      cloud_cost_rate REAL NOT NULL,
      fee_rate REAL NOT NULL,
      refund_rate REAL NOT NULL,
      note TEXT NOT NULL,
      computed_snapshot TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      save_mode TEXT NOT NULL,
      FOREIGN KEY (record_id) REFERENCES records(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      UNIQUE (record_id, version_number)
    );
  `);
}

export function createDatabase(databasePath: string): AppDatabase {
  mkdirSync(dirname(databasePath), { recursive: true });
  const db = new Database(databasePath);
  migrateDatabase(db);
  return db;
}

export function createProductionDatabase(): AppDatabase {
  const databasePath = resolve(process.cwd(), 'data', 'cloud-storage.sqlite');
  return createDatabase(databasePath);
}

export function createTestDatabase(): AppDatabase {
  const db = new Database(':memory:');
  migrateDatabase(db);
  return db;
}

export function seedAdminUser(db: AppDatabase, input: AdminSeedInput): void {
  const existing = db
    .prepare('SELECT id FROM users WHERE username = ?')
    .get(input.username) as { id: string } | undefined;

  if (existing) {
    return;
  }

  const password = hashPassword(input.password);
  db.prepare(
    `
      INSERT INTO users (id, username, password_salt, password_hash, created_at)
      VALUES (@id, @username, @passwordSalt, @passwordHash, @createdAt)
    `,
  ).run({
    id: createId('usr'),
    username: input.username,
    passwordSalt: password.salt,
    passwordHash: password.hash,
    createdAt: new Date().toISOString(),
  });
}
