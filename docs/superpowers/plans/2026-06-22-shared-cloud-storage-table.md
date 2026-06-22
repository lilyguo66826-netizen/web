# Shared Cloud Storage Table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the current local Vue calculator into a shared online cloud-storage revenue table with public read access, authenticated editing, append-only version history, and automatic metric calculation.

**Architecture:** Keep formulas in a shared TypeScript domain module, then use a lightweight Express API backed by SQLite for authentication, records, immutable versions, and conflict checks. The Vue app reads and writes through typed API helpers; Pinia stores session, table data, form drafts, and row editing state, while focused components render the composer, table, row editor, and history drawer.

**Tech Stack:** Vue 3 Composition API, TypeScript, Pinia setup stores, Vue Router lazy loading, Tailwind CSS, Vite, Vitest, Express, SQLite via `better-sqlite3`, Node `crypto` for password/session utilities.

---

## File Structure

- Create `src/domain/cloudStorageMetrics.ts`: shared types, region templates, numeric normalization, and metric calculation.
- Create `src/domain/cloudStorageMetrics.spec.ts`: unit tests for formulas, defaults, zero denominators, and anomaly detection.
- Create `server/db.ts`: SQLite connection, schema migration, admin user seeding, and test database factory.
- Create `server/security.ts`: password hashing, password verification, session token generation, and cookie parsing.
- Create `server/recordsRepository.ts`: create, overwrite, duplicate, list latest records, and list version history.
- Create `server/authRepository.ts`: user lookup, session creation, session lookup, session deletion.
- Create `server/http.ts`: Express app factory and API routes.
- Create `server/index.ts`: API server entrypoint.
- Create `server/*.spec.ts`: repository, auth, and route tests.
- Modify `package.json`: add API dependencies and scripts.
- Modify `vite.config.ts`: proxy `/api` to the local API server.
- Modify `tsconfig.json`: include the shared domain module and existing Vue files.
- Create `tsconfig.server.json`: compile server TypeScript.
- Create `src/services/cloudStorageApi.ts`: typed API client with `try...catch` wrappers.
- Create `src/stores/cloudStorageTable.ts`: Pinia setup store for session, records, drafts, edits, history, and errors.
- Replace `src/views/DeviceCalculatorView.vue`: shared table workbench view.
- Create `src/components/cloud-storage/AuthPanel.vue`: login/logout UI.
- Create `src/components/cloud-storage/RecordComposer.vue`: top add-record form.
- Create `src/components/cloud-storage/RecordTable.vue`: current records grid.
- Create `src/components/cloud-storage/RecordRowEditor.vue`: editable row fields and save actions.
- Create `src/components/cloud-storage/RecordHistoryDrawer.vue`: read-only version list.
- Create `src/components/cloud-storage/MetricCell.vue`: formatted number/percent/currency display.

---

### Task 0: Add API Tooling And Server Build Scripts

**Files:**
- Modify: `package.json`
- Modify: `vite.config.ts`
- Create: `tsconfig.server.json`

- [ ] **Step 1: Run the current verification baseline**

Run:

```powershell
npm test
npm run build
```

Expected: existing calculator tests and build either pass or expose current unrelated failures before this feature begins.

- [ ] **Step 2: Install backend dependencies**

Run:

```powershell
npm install express better-sqlite3
npm install -D tsx @types/express @types/better-sqlite3
```

Expected: `package.json` and `package-lock.json` update with `express`, `better-sqlite3`, `tsx`, `@types/express`, and `@types/better-sqlite3`.

- [ ] **Step 3: Update scripts in `package.json`**

Change the scripts block to:

```json
{
  "dev": "vite",
  "api:dev": "tsx watch server/index.ts",
  "api:start": "node dist-server/index.js",
  "build": "vue-tsc --noEmit && vite build && tsc -p tsconfig.server.json",
  "preview": "vite preview",
  "test": "vitest run",
  "test:watch": "vitest",
  "lint": "eslint \"src/**/*.{ts,vue}\" \"server/**/*.ts\" --max-warnings 0",
  "format": "prettier --write \"src/**/*.{ts,vue,css,md}\" \"server/**/*.ts\" \"*.{json,js,cjs,ts}\""
}
```

- [ ] **Step 4: Create `tsconfig.server.json`**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "CommonJS",
    "outDir": "dist-server",
    "rootDir": ".",
    "types": ["node", "vitest/globals"],
    "lib": ["ES2020"]
  },
  "include": ["server/**/*.ts", "src/domain/**/*.ts"],
  "exclude": ["server/**/*.spec.ts", "src/**/*.spec.ts", "node_modules", "dist", "dist-server"]
}
```

- [ ] **Step 5: Add the Vite API proxy**

Update `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4174',
        changeOrigin: true,
      },
    },
  },
});
```

- [ ] **Step 6: Verify tooling**

Run:

```powershell
npm run build
```

Expected: server build may fail until `server/index.ts` exists in Task 5. Frontend TypeScript should still typecheck.

- [ ] **Step 7: Commit**

```powershell
git add package.json package-lock.json vite.config.ts tsconfig.server.json
git commit -m "chore: add shared table api tooling"
```

### Task 1: Add Shared Cloud Storage Calculation Domain

**Files:**
- Create: `src/domain/cloudStorageMetrics.ts`
- Create: `src/domain/cloudStorageMetrics.spec.ts`

- [ ] **Step 1: Write failing formula tests**

Create `src/domain/cloudStorageMetrics.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  calculateCloudStorageMetrics,
  getRegionRateTemplate,
  normalizePercentInput,
} from './cloudStorageMetrics';

describe('cloudStorageMetrics', () => {
  it('calculates domestic cloud storage metrics from row inputs', () => {
    const result = calculateCloudStorageMetrics({
      name: '国内新品',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: 'baseline',
    });

    expect(result.cloudRevenue).toBe(1000);
    expect(result.deviceActivationRate).toBe(0.1);
    expect(result.survivingDeviceCount).toBe(800);
    expect(result.cloudActivationRate).toBe(0.125);
    expect(result.cloudCost).toBe(550);
    expect(result.feeCost).toBe(5);
    expect(result.refundCost).toBe(20);
    expect(result.totalCost).toBe(575);
    expect(result.profit).toBe(425);
    expect(result.profitMargin).toBe(0.425);
    expect(result.hasCloudActivationAnomaly).toBe(false);
  });

  it('uses overseas default fee templates', () => {
    expect(getRegionRateTemplate('overseas')).toEqual({
      cloudCostRate: 0.71,
      feeRate: 0.16,
      refundRate: 0.01,
    });
  });

  it('normalizes percent input from UI values', () => {
    expect(normalizePercentInput(55)).toBe(0.55);
    expect(normalizePercentInput(0.55)).toBe(0.55);
    expect(normalizePercentInput(-1)).toBe(0);
  });

  it('returns zero ratios when denominators are zero', () => {
    const result = calculateCloudStorageMetrics({
      name: 'zero',
      region: 'domestic',
      deviceTargetSales: 0,
      paidDeviceCount: 10,
      deviceSurvivalRate: 0,
      cloudPrice: 0,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    expect(result.deviceActivationRate).toBe(0);
    expect(result.cloudActivationRate).toBe(0);
    expect(result.profitMargin).toBe(0);
  });

  it('flags rows where paid cloud devices exceed surviving devices', () => {
    const result = calculateCloudStorageMetrics({
      name: 'anomaly',
      region: 'domestic',
      deviceTargetSales: 100,
      paidDeviceCount: 90,
      deviceSurvivalRate: 0.5,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    expect(result.survivingDeviceCount).toBe(50);
    expect(result.cloudActivationRate).toBe(1.8);
    expect(result.hasCloudActivationAnomaly).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- src/domain/cloudStorageMetrics.spec.ts
```

Expected: FAIL because `src/domain/cloudStorageMetrics.ts` does not exist.

- [ ] **Step 3: Implement the shared domain module**

Create `src/domain/cloudStorageMetrics.ts`:

```ts
export type Region = 'domestic' | 'overseas';

export type SaveMode = 'create' | 'overwrite' | 'duplicate';

export interface CloudStorageRecordInput {
  name: string;
  region: Region;
  deviceTargetSales: number;
  paidDeviceCount: number;
  deviceSurvivalRate: number;
  cloudPrice: number;
  cloudCostRate: number;
  feeRate: number;
  refundRate: number;
  note: string;
}

export interface RegionRateTemplate {
  cloudCostRate: number;
  feeRate: number;
  refundRate: number;
}

export interface CloudStorageMetrics {
  cloudRevenue: number;
  deviceActivationRate: number;
  survivingDeviceCount: number;
  cloudActivationRate: number;
  cloudCost: number;
  feeCost: number;
  refundCost: number;
  totalCost: number;
  profit: number;
  profitMargin: number;
  hasCloudActivationAnomaly: boolean;
}

export interface CloudStorageRecordVersion extends CloudStorageRecordInput {
  id: string;
  recordId: string;
  versionNumber: number;
  computedSnapshot: CloudStorageMetrics;
  createdBy: string;
  createdAt: string;
  saveMode: SaveMode;
}

export interface CloudStorageRecord {
  id: string;
  latestVersionId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  latestVersion: CloudStorageRecordVersion;
}

export interface AuthUser {
  id: string;
  username: string;
}

export const REGION_RATE_TEMPLATES: Record<Region, RegionRateTemplate> = {
  domestic: {
    cloudCostRate: 0.55,
    feeRate: 0.005,
    refundRate: 0.02,
  },
  overseas: {
    cloudCostRate: 0.71,
    feeRate: 0.16,
    refundRate: 0.01,
  },
};

export function getRegionRateTemplate(region: Region): RegionRateTemplate {
  return REGION_RATE_TEMPLATES[region];
}

export function normalizeNumber(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, value);
}

export function normalizePercentInput(value: number): number {
  const numericValue = normalizeNumber(value);

  if (numericValue > 1) {
    return numericValue / 100;
  }

  return numericValue;
}

function divideOrZero(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0;
  }

  return numerator / denominator;
}

export function normalizeRecordInput(input: CloudStorageRecordInput): CloudStorageRecordInput {
  return {
    name: input.name.trim(),
    region: input.region,
    deviceTargetSales: normalizeNumber(input.deviceTargetSales),
    paidDeviceCount: normalizeNumber(input.paidDeviceCount),
    deviceSurvivalRate: normalizePercentInput(input.deviceSurvivalRate),
    cloudPrice: normalizeNumber(input.cloudPrice),
    cloudCostRate: normalizePercentInput(input.cloudCostRate),
    feeRate: normalizePercentInput(input.feeRate),
    refundRate: normalizePercentInput(input.refundRate),
    note: input.note.trim(),
  };
}

export function calculateCloudStorageMetrics(input: CloudStorageRecordInput): CloudStorageMetrics {
  const normalized = normalizeRecordInput(input);
  const cloudRevenue = normalized.cloudPrice * normalized.paidDeviceCount;
  const deviceActivationRate = divideOrZero(
    normalized.paidDeviceCount,
    normalized.deviceTargetSales,
  );
  const survivingDeviceCount = normalized.deviceTargetSales * normalized.deviceSurvivalRate;
  const cloudActivationRate = divideOrZero(normalized.paidDeviceCount, survivingDeviceCount);
  const cloudCost = cloudRevenue * normalized.cloudCostRate;
  const feeCost = cloudRevenue * normalized.feeRate;
  const refundCost = cloudRevenue * normalized.refundRate;
  const totalCost = cloudCost + feeCost + refundCost;
  const profit = cloudRevenue - totalCost;
  const profitMargin = divideOrZero(profit, cloudRevenue);

  return {
    cloudRevenue,
    deviceActivationRate,
    survivingDeviceCount,
    cloudActivationRate,
    cloudCost,
    feeCost,
    refundCost,
    totalCost,
    profit,
    profitMargin,
    hasCloudActivationAnomaly:
      survivingDeviceCount > 0 && normalized.paidDeviceCount > survivingDeviceCount,
  };
}
```

- [ ] **Step 4: Verify formulas pass**

Run:

```powershell
npm test -- src/domain/cloudStorageMetrics.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/domain/cloudStorageMetrics.ts src/domain/cloudStorageMetrics.spec.ts
git commit -m "feat: add cloud storage metric domain"
```

### Task 2: Add SQLite Schema And Admin Seeding

**Files:**
- Create: `server/db.ts`
- Create: `server/security.ts`
- Create: `server/db.spec.ts`

- [ ] **Step 1: Write failing database tests**

Create `server/db.spec.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- server/db.spec.ts
```

Expected: FAIL because `server/db.ts` and `server/security.ts` do not exist.

- [ ] **Step 3: Implement password and session utilities**

Create `server/security.ts`:

```ts
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

const PASSWORD_HASH_ITERATIONS = 120000;
const SESSION_BYTES = 32;

export interface ParsedCookie {
  name: string;
  value: string;
}

export function createId(prefix: string): string {
  return `${prefix}_${randomBytes(16).toString('hex')}`;
}

export function createSessionToken(): string {
  return randomBytes(SESSION_BYTES).toString('hex');
}

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')): {
  salt: string;
  hash: string;
} {
  const hash = createHash('sha256');
  let current = `${salt}:${password}`;

  for (let index = 0; index < PASSWORD_HASH_ITERATIONS; index += 1) {
    hash.update(current);
    current = hash.digest('hex');
  }

  return {
    salt,
    hash: current,
  };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = hashPassword(password, salt).hash;
  const actualBuffer = Buffer.from(actual, 'hex');
  const expectedBuffer = Buffer.from(expectedHash, 'hex');

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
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
```

- [ ] **Step 4: Implement SQLite migration and admin seed**

Create `server/db.ts`:

```ts
import Database from 'better-sqlite3';
import { dirname, resolve } from 'path';
import { mkdirSync } from 'fs';
import { hashPassword, createId } from './security';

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
```

- [ ] **Step 5: Verify schema tests pass**

Run:

```powershell
npm test -- server/db.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add server/db.ts server/security.ts server/db.spec.ts
git commit -m "feat: add shared table database schema"
```

### Task 3: Add Record Version Repository

**Files:**
- Create: `server/recordsRepository.ts`
- Create: `server/recordsRepository.spec.ts`

- [ ] **Step 1: Write failing repository tests**

Create `server/recordsRepository.spec.ts`:

```ts
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createTestDatabase, seedAdminUser } from './db';
import {
  createRecord,
  duplicateRecord,
  listRecordVersions,
  listRecords,
  overwriteRecord,
} from './recordsRepository';

function createSeededDb() {
  const db = createTestDatabase();
  seedAdminUser(db, {
    username: 'admin',
    password: 'secret123',
  });
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get('admin') as { id: string };
  return { db, userId: user.id };
}

describe('recordsRepository', () => {
  it('creates a record with an initial immutable version', () => {
    const { db, userId } = createSeededDb();
    const record = createRecord(db, userId, {
      name: 'A',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    expect(record.latestVersion.versionNumber).toBe(1);
    expect(record.latestVersion.saveMode).toBe('create');
    expect(record.latestVersion.computedSnapshot.cloudRevenue).toBe(1000);
    expect(listRecords(db)).toHaveLength(1);
  });

  it('overwrites by appending a new version to the same record', () => {
    const { db, userId } = createSeededDb();
    const record = createRecord(db, userId, {
      name: 'A',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    const updated = overwriteRecord(db, userId, record.id, record.latestVersion.id, {
      name: 'A updated',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 120,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: 'edited',
    });

    expect(updated.id).toBe(record.id);
    expect(updated.latestVersion.versionNumber).toBe(2);
    expect(updated.latestVersion.saveMode).toBe('overwrite');
    expect(listRecordVersions(db, record.id).map((version) => version.versionNumber)).toEqual([2, 1]);
  });

  it('duplicates by creating a new logical record', () => {
    const { db, userId } = createSeededDb();
    const record = createRecord(db, userId, {
      name: 'A',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    const duplicate = duplicateRecord(db, userId, record.id, record.latestVersion.id, {
      name: 'A copy',
      region: 'overseas',
      deviceTargetSales: 1000,
      paidDeviceCount: 90,
      deviceSurvivalRate: 0.75,
      cloudPrice: 12,
      cloudCostRate: 0.71,
      feeRate: 0.16,
      refundRate: 0.01,
      note: 'copy',
    });

    expect(duplicate.id).not.toBe(record.id);
    expect(duplicate.latestVersion.versionNumber).toBe(1);
    expect(duplicate.latestVersion.saveMode).toBe('duplicate');
    expect(listRecords(db)).toHaveLength(2);
  });

  it('rejects stale overwrite attempts', () => {
    const { db, userId } = createSeededDb();
    const record = createRecord(db, userId, {
      name: 'A',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
    });

    overwriteRecord(db, userId, record.id, record.latestVersion.id, {
      ...record.latestVersion,
      paidDeviceCount: 110,
      note: 'first edit',
    });

    expect(() =>
      overwriteRecord(db, userId, record.id, record.latestVersion.id, {
        ...record.latestVersion,
        paidDeviceCount: 120,
        note: 'stale edit',
      }),
    ).toThrow('VERSION_CONFLICT');
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- server/recordsRepository.spec.ts
```

Expected: FAIL because `server/recordsRepository.ts` does not exist.

- [ ] **Step 3: Implement repository mapping and write paths**

Create `server/recordsRepository.ts` with these exported functions:

```ts
import type { AppDatabase } from './db';
import { createId } from './security';
import {
  calculateCloudStorageMetrics,
  type CloudStorageRecord,
  type CloudStorageRecordInput,
  type CloudStorageRecordVersion,
  type Region,
  type SaveMode,
  normalizeRecordInput,
} from '../src/domain/cloudStorageMetrics';

interface VersionRow {
  id: string;
  record_id: string;
  version_number: number;
  name: string;
  region: Region;
  device_target_sales: number;
  paid_device_count: number;
  device_survival_rate: number;
  cloud_price: number;
  cloud_cost_rate: number;
  fee_rate: number;
  refund_rate: number;
  note: string;
  computed_snapshot: string;
  created_by: string;
  created_at: string;
  save_mode: SaveMode;
}

interface RecordRow {
  id: string;
  latest_version_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

function mapVersion(row: VersionRow): CloudStorageRecordVersion {
  return {
    id: row.id,
    recordId: row.record_id,
    versionNumber: row.version_number,
    name: row.name,
    region: row.region,
    deviceTargetSales: row.device_target_sales,
    paidDeviceCount: row.paid_device_count,
    deviceSurvivalRate: row.device_survival_rate,
    cloudPrice: row.cloud_price,
    cloudCostRate: row.cloud_cost_rate,
    feeRate: row.fee_rate,
    refundRate: row.refund_rate,
    note: row.note,
    computedSnapshot: JSON.parse(row.computed_snapshot) as CloudStorageRecordVersion['computedSnapshot'],
    createdBy: row.created_by,
    createdAt: row.created_at,
    saveMode: row.save_mode,
  };
}

function mapRecord(recordRow: RecordRow, versionRow: VersionRow): CloudStorageRecord {
  return {
    id: recordRow.id,
    latestVersionId: recordRow.latest_version_id,
    createdBy: recordRow.created_by,
    createdAt: recordRow.created_at,
    updatedAt: recordRow.updated_at,
    latestVersion: mapVersion(versionRow),
  };
}

function insertVersion(
  db: AppDatabase,
  recordId: string,
  userId: string,
  versionNumber: number,
  saveMode: SaveMode,
  input: CloudStorageRecordInput,
): CloudStorageRecordVersion {
  const normalized = normalizeRecordInput(input);
  const computedSnapshot = calculateCloudStorageMetrics(normalized);
  const versionId = createId('ver');
  const createdAt = new Date().toISOString();

  db.prepare(
    `
      INSERT INTO record_versions (
        id, record_id, version_number, name, region, device_target_sales,
        paid_device_count, device_survival_rate, cloud_price, cloud_cost_rate,
        fee_rate, refund_rate, note, computed_snapshot, created_by, created_at, save_mode
      )
      VALUES (
        @id, @recordId, @versionNumber, @name, @region, @deviceTargetSales,
        @paidDeviceCount, @deviceSurvivalRate, @cloudPrice, @cloudCostRate,
        @feeRate, @refundRate, @note, @computedSnapshot, @createdBy, @createdAt, @saveMode
      )
    `,
  ).run({
    id: versionId,
    recordId,
    versionNumber,
    name: normalized.name,
    region: normalized.region,
    deviceTargetSales: normalized.deviceTargetSales,
    paidDeviceCount: normalized.paidDeviceCount,
    deviceSurvivalRate: normalized.deviceSurvivalRate,
    cloudPrice: normalized.cloudPrice,
    cloudCostRate: normalized.cloudCostRate,
    feeRate: normalized.feeRate,
    refundRate: normalized.refundRate,
    note: normalized.note,
    computedSnapshot: JSON.stringify(computedSnapshot),
    createdBy: userId,
    createdAt,
    saveMode,
  });

  const row = db.prepare('SELECT * FROM record_versions WHERE id = ?').get(versionId) as VersionRow;
  return mapVersion(row);
}

function getLatestRecord(db: AppDatabase, recordId: string): CloudStorageRecord {
  const recordRow = db.prepare('SELECT * FROM records WHERE id = ?').get(recordId) as
    | RecordRow
    | undefined;

  if (!recordRow) {
    throw new Error('RECORD_NOT_FOUND');
  }

  const versionRow = db
    .prepare('SELECT * FROM record_versions WHERE id = ?')
    .get(recordRow.latest_version_id) as VersionRow;

  return mapRecord(recordRow, versionRow);
}

export function listRecords(db: AppDatabase): CloudStorageRecord[] {
  const rows = db
    .prepare(
      `
        SELECT records.* FROM records
        JOIN record_versions ON record_versions.id = records.latest_version_id
        ORDER BY records.updated_at DESC
      `,
    )
    .all() as RecordRow[];

  return rows.map((row) => getLatestRecord(db, row.id));
}

export function listRecordVersions(db: AppDatabase, recordId: string): CloudStorageRecordVersion[] {
  const rows = db
    .prepare('SELECT * FROM record_versions WHERE record_id = ? ORDER BY version_number DESC')
    .all(recordId) as VersionRow[];

  return rows.map(mapVersion);
}

export function createRecord(
  db: AppDatabase,
  userId: string,
  input: CloudStorageRecordInput,
): CloudStorageRecord {
  const transaction = db.transaction(() => {
    const recordId = createId('rec');
    const createdAt = new Date().toISOString();
    const version = insertVersion(db, recordId, userId, 1, 'create', input);

    db.prepare(
      `
        INSERT INTO records (id, latest_version_id, created_by, created_at, updated_at)
        VALUES (@id, @latestVersionId, @createdBy, @createdAt, @updatedAt)
      `,
    ).run({
      id: recordId,
      latestVersionId: version.id,
      createdBy: userId,
      createdAt,
      updatedAt: createdAt,
    });

    return getLatestRecord(db, recordId);
  });

  return transaction();
}

export function overwriteRecord(
  db: AppDatabase,
  userId: string,
  recordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): CloudStorageRecord {
  const transaction = db.transaction(() => {
    const current = getLatestRecord(db, recordId);

    if (current.latestVersionId !== expectedLatestVersionId) {
      throw new Error('VERSION_CONFLICT');
    }

    const version = insertVersion(
      db,
      recordId,
      userId,
      current.latestVersion.versionNumber + 1,
      'overwrite',
      input,
    );

    db.prepare('UPDATE records SET latest_version_id = ?, updated_at = ? WHERE id = ?').run(
      version.id,
      version.createdAt,
      recordId,
    );

    return getLatestRecord(db, recordId);
  });

  return transaction();
}

export function duplicateRecord(
  db: AppDatabase,
  userId: string,
  sourceRecordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): CloudStorageRecord {
  const source = getLatestRecord(db, sourceRecordId);

  if (source.latestVersionId !== expectedLatestVersionId) {
    throw new Error('VERSION_CONFLICT');
  }

  const transaction = db.transaction(() => {
    const recordId = createId('rec');
    const createdAt = new Date().toISOString();
    const version = insertVersion(db, recordId, userId, 1, 'duplicate', input);

    db.prepare(
      `
        INSERT INTO records (id, latest_version_id, created_by, created_at, updated_at)
        VALUES (@id, @latestVersionId, @createdBy, @createdAt, @updatedAt)
      `,
    ).run({
      id: recordId,
      latestVersionId: version.id,
      createdBy: userId,
      createdAt,
      updatedAt: createdAt,
    });

    return getLatestRecord(db, recordId);
  });

  return transaction();
}
```

- [ ] **Step 4: Verify repository tests pass**

Run:

```powershell
npm test -- server/recordsRepository.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add server/recordsRepository.ts server/recordsRepository.spec.ts
git commit -m "feat: add record version repository"
```

### Task 4: Add Authentication Repository And Session Checks

**Files:**
- Create: `server/authRepository.ts`
- Create: `server/authRepository.spec.ts`

- [ ] **Step 1: Write failing auth repository tests**

Create `server/authRepository.spec.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- server/authRepository.spec.ts
```

Expected: FAIL because `server/authRepository.ts` does not exist.

- [ ] **Step 3: Implement auth repository**

Create `server/authRepository.ts`:

```ts
import type { AuthUser } from '../src/domain/cloudStorageMetrics';
import type { AppDatabase } from './db';
import { createSessionToken, verifyPassword } from './security';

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
```

- [ ] **Step 4: Verify auth repository tests pass**

Run:

```powershell
npm test -- server/authRepository.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add server/authRepository.ts server/authRepository.spec.ts
git commit -m "feat: add session authentication repository"
```

### Task 5: Add Express API Routes

**Files:**
- Create: `server/http.ts`
- Create: `server/index.ts`
- Create: `server/http.spec.ts`

- [ ] **Step 1: Write failing route tests**

Create `server/http.spec.ts`:

```ts
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createTestDatabase, seedAdminUser } from './db';
import { createApp } from './http';

async function parseJson(response: Response): Promise<unknown> {
  return response.json() as Promise<unknown>;
}

describe('http api', () => {
  it('allows anonymous users to read records', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    const response = await fetch(`http://127.0.0.1:${port}/api/records`);
    server.close();

    expect(response.status).toBe(200);
    expect(await parseJson(response)).toEqual({ records: [] });
  });

  it('requires login for writes', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    const response = await fetch(`http://127.0.0.1:${port}/api/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    server.close();

    expect(response.status).toBe(401);
  });

  it('logs in and creates a record', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    const login = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'secret123' }),
    });
    const cookie = login.headers.get('set-cookie') ?? '';

    const create = await fetch(`http://127.0.0.1:${port}/api/records`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        name: 'A',
        region: 'domestic',
        deviceTargetSales: 1000,
        paidDeviceCount: 100,
        deviceSurvivalRate: 0.8,
        cloudPrice: 10,
        cloudCostRate: 0.55,
        feeRate: 0.005,
        refundRate: 0.02,
        note: '',
      }),
    });
    server.close();

    expect(login.status).toBe(200);
    expect(create.status).toBe(201);
  });
});
```

- [ ] **Step 2: Run the route tests and verify failure**

Run:

```powershell
npm test -- server/http.spec.ts
```

Expected: FAIL because `server/http.ts` does not exist.

- [ ] **Step 3: Implement Express routes**

Create `server/http.ts` with these behaviors:

```ts
import express, { type Request, type Response } from 'express';
import type { AppDatabase } from './db';
import { createSession, deleteSession, findUserByCredentials, getSessionUser } from './authRepository';
import { getCookieValue } from './security';
import {
  createRecord,
  duplicateRecord,
  listRecordVersions,
  listRecords,
  overwriteRecord,
} from './recordsRepository';
import type { AuthUser, CloudStorageRecordInput, Region } from '../src/domain/cloudStorageMetrics';

const SESSION_COOKIE = 'gyl_session';

interface AuthedRequest extends Request {
  user: AuthUser;
}

function isRegion(value: unknown): value is Region {
  return value === 'domestic' || value === 'overseas';
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function parseRecordInput(body: unknown): CloudStorageRecordInput {
  const input = body as Partial<Record<keyof CloudStorageRecordInput, unknown>>;
  const region = input.region;

  if (!isRegion(region)) {
    throw new Error('INVALID_REGION');
  }

  const name = readString(input.name).trim();

  if (name.length === 0) {
    throw new Error('INVALID_NAME');
  }

  return {
    name,
    region,
    deviceTargetSales: readNumber(input.deviceTargetSales),
    paidDeviceCount: readNumber(input.paidDeviceCount),
    deviceSurvivalRate: readNumber(input.deviceSurvivalRate),
    cloudPrice: readNumber(input.cloudPrice),
    cloudCostRate: readNumber(input.cloudCostRate),
    feeRate: readNumber(input.feeRate),
    refundRate: readNumber(input.refundRate),
    note: readString(input.note),
  };
}

function sendError(response: Response, status: number, code: string): void {
  response.status(status).json({ error: { code } });
}

export function createApp(db: AppDatabase): express.Express {
  const app = express();
  app.use(express.json());

  function readUser(request: Request): AuthUser | null {
    return getSessionUser(db, getCookieValue(request.headers.cookie, SESSION_COOKIE));
  }

  function requireAuth(request: Request, response: Response, next: () => void): void {
    const user = readUser(request);

    if (!user) {
      sendError(response, 401, 'AUTH_REQUIRED');
      return;
    }

    (request as AuthedRequest).user = user;
    next();
  }

  app.get('/api/auth/me', (request, response) => {
    response.json({ user: readUser(request) });
  });

  app.post('/api/auth/login', (request, response) => {
    const username = readString(request.body.username);
    const password = readString(request.body.password);
    const user = findUserByCredentials(db, username, password);

    if (!user) {
      sendError(response, 401, 'INVALID_CREDENTIALS');
      return;
    }

    const session = createSession(db, user.id);
    response.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(session.token)}; HttpOnly; Path=/; SameSite=Lax; Expires=${new Date(
        session.expiresAt,
      ).toUTCString()}`,
    );
    response.json({ user });
  });

  app.post('/api/auth/logout', (request, response) => {
    deleteSession(db, getCookieValue(request.headers.cookie, SESSION_COOKIE));
    response.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
    response.json({ ok: true });
  });

  app.get('/api/records', (_request, response) => {
    response.json({ records: listRecords(db) });
  });

  app.get('/api/records/:id/versions', (request, response) => {
    response.json({ versions: listRecordVersions(db, request.params.id) });
  });

  app.post('/api/records', requireAuth, (request, response) => {
    try {
      const record = createRecord(db, (request as AuthedRequest).user.id, parseRecordInput(request.body));
      response.status(201).json({ record });
    } catch (error) {
      sendError(response, 400, error instanceof Error ? error.message : 'INVALID_INPUT');
    }
  });

  app.post('/api/records/:id/overwrite', requireAuth, (request, response) => {
    try {
      const expectedLatestVersionId = readString(request.body.expectedLatestVersionId);
      const record = overwriteRecord(
        db,
        (request as AuthedRequest).user.id,
        request.params.id,
        expectedLatestVersionId,
        parseRecordInput(request.body.input),
      );
      response.json({ record });
    } catch (error) {
      const code = error instanceof Error ? error.message : 'INVALID_INPUT';
      sendError(response, code === 'VERSION_CONFLICT' ? 409 : 400, code);
    }
  });

  app.post('/api/records/:id/duplicate', requireAuth, (request, response) => {
    try {
      const expectedLatestVersionId = readString(request.body.expectedLatestVersionId);
      const record = duplicateRecord(
        db,
        (request as AuthedRequest).user.id,
        request.params.id,
        expectedLatestVersionId,
        parseRecordInput(request.body.input),
      );
      response.status(201).json({ record });
    } catch (error) {
      const code = error instanceof Error ? error.message : 'INVALID_INPUT';
      sendError(response, code === 'VERSION_CONFLICT' ? 409 : 400, code);
    }
  });

  return app;
}
```

- [ ] **Step 4: Add server entrypoint**

Create `server/index.ts`:

```ts
import { createProductionDatabase, seedAdminUser } from './db';
import { createApp } from './http';

const PORT = Number(process.env.PORT ?? 4174);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin123';

const db = createProductionDatabase();
seedAdminUser(db, {
  username: ADMIN_USERNAME,
  password: ADMIN_PASSWORD,
});

createApp(db).listen(PORT, () => {
  console.log(`Cloud storage table API listening on http://localhost:${PORT}`);
});
```

- [ ] **Step 5: Verify route tests pass**

Run:

```powershell
npm test -- server/http.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Verify server build**

Run:

```powershell
npm run build
```

Expected: PASS after frontend references are still compatible.

- [ ] **Step 7: Commit**

```powershell
git add server/http.ts server/index.ts server/http.spec.ts package.json package-lock.json vite.config.ts tsconfig.server.json
git commit -m "feat: add shared table api routes"
```

### Task 6: Add Typed Frontend API Client

**Files:**
- Create: `src/services/cloudStorageApi.ts`
- Create: `src/services/cloudStorageApi.spec.ts`

- [ ] **Step 1: Write failing API client tests**

Create `src/services/cloudStorageApi.spec.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CloudStorageApiError, getRecords, login } from './cloudStorageApi';

describe('cloudStorageApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads records from the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ records: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(getRecords()).resolves.toEqual([]);
  });

  it('maps API errors into typed errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ error: { code: 'INVALID_CREDENTIALS' } }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(login('admin', 'wrong')).rejects.toBeInstanceOf(CloudStorageApiError);
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- src/services/cloudStorageApi.spec.ts
```

Expected: FAIL because `src/services/cloudStorageApi.ts` does not exist.

- [ ] **Step 3: Implement typed API helpers with `try...catch`**

Create `src/services/cloudStorageApi.ts`:

```ts
import type {
  AuthUser,
  CloudStorageRecord,
  CloudStorageRecordInput,
  CloudStorageRecordVersion,
} from '@/domain/cloudStorageMetrics';

interface ApiErrorPayload {
  error?: {
    code?: string;
  };
}

interface RecordsResponse {
  records: CloudStorageRecord[];
}

interface RecordResponse {
  record: CloudStorageRecord;
}

interface VersionsResponse {
  versions: CloudStorageRecordVersion[];
}

interface AuthResponse {
  user: AuthUser | null;
}

export class CloudStorageApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & ApiErrorPayload;

  if (!response.ok) {
    throw new CloudStorageApiError(response.status, payload.error?.code ?? 'REQUEST_FAILED');
  }

  return payload;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(path, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });

    return await readJson<T>(response);
  } catch (error) {
    if (error instanceof CloudStorageApiError) {
      throw error;
    }

    throw new CloudStorageApiError(0, 'NETWORK_ERROR');
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await request<AuthResponse>('/api/auth/me');
  return response.user;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const response = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

  if (!response.user) {
    throw new CloudStorageApiError(401, 'INVALID_CREDENTIALS');
  }

  return response.user;
}

export async function logout(): Promise<void> {
  await request<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function getRecords(): Promise<CloudStorageRecord[]> {
  const response = await request<RecordsResponse>('/api/records');
  return response.records;
}

export async function getRecordVersions(recordId: string): Promise<CloudStorageRecordVersion[]> {
  const response = await request<VersionsResponse>(`/api/records/${recordId}/versions`);
  return response.versions;
}

export async function createRecord(input: CloudStorageRecordInput): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>('/api/records', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.record;
}

export async function overwriteRecord(
  recordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>(`/api/records/${recordId}/overwrite`, {
    method: 'POST',
    body: JSON.stringify({
      expectedLatestVersionId,
      input,
    }),
  });
  return response.record;
}

export async function duplicateRecord(
  recordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>(`/api/records/${recordId}/duplicate`, {
    method: 'POST',
    body: JSON.stringify({
      expectedLatestVersionId,
      input,
    }),
  });
  return response.record;
}
```

- [ ] **Step 4: Verify API client tests pass**

Run:

```powershell
npm test -- src/services/cloudStorageApi.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/services/cloudStorageApi.ts src/services/cloudStorageApi.spec.ts
git commit -m "feat: add shared table api client"
```

### Task 7: Add Pinia Store For Session, Records, Drafts, And History

**Files:**
- Create: `src/stores/cloudStorageTable.ts`
- Create: `src/stores/cloudStorageTable.spec.ts`

- [ ] **Step 1: Write failing store tests**

Create `src/stores/cloudStorageTable.spec.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useCloudStorageTableStore } from './cloudStorageTable';
import { getRegionRateTemplate } from '@/domain/cloudStorageMetrics';

describe('useCloudStorageTableStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('prefills rates when region changes', () => {
    const store = useCloudStorageTableStore();

    store.setDraftRegion('overseas');

    expect(store.draft.cloudCostRate).toBe(getRegionRateTemplate('overseas').cloudCostRate);
    expect(store.draft.feeRate).toBe(getRegionRateTemplate('overseas').feeRate);
    expect(store.draft.refundRate).toBe(getRegionRateTemplate('overseas').refundRate);
  });

  it('exposes read-only state for anonymous users', () => {
    const store = useCloudStorageTableStore();

    expect(store.canEdit).toBe(false);
  });

  it('sets a friendly error message for auth errors', () => {
    const store = useCloudStorageTableStore();

    store.setErrorCode('AUTH_REQUIRED');

    expect(store.errorMessage).toContain('登录');
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- src/stores/cloudStorageTable.spec.ts
```

Expected: FAIL because `src/stores/cloudStorageTable.ts` does not exist.

- [ ] **Step 3: Implement setup store**

Create `src/stores/cloudStorageTable.ts` with these state fields and actions:

```ts
import { computed, reactive, ref } from 'vue';
import { defineStore } from 'pinia';
import {
  getRegionRateTemplate,
  type AuthUser,
  type CloudStorageRecord,
  type CloudStorageRecordInput,
  type CloudStorageRecordVersion,
  type Region,
} from '@/domain/cloudStorageMetrics';
import {
  CloudStorageApiError,
  createRecord,
  duplicateRecord,
  getCurrentUser,
  getRecordVersions,
  getRecords,
  login,
  logout,
  overwriteRecord,
} from '@/services/cloudStorageApi';

function createDefaultDraft(): CloudStorageRecordInput {
  const template = getRegionRateTemplate('domestic');

  return {
    name: '',
    region: 'domestic',
    deviceTargetSales: 0,
    paidDeviceCount: 0,
    deviceSurvivalRate: 0.8,
    cloudPrice: 0,
    cloudCostRate: template.cloudCostRate,
    feeRate: template.feeRate,
    refundRate: template.refundRate,
    note: '',
  };
}

function messageForError(code: string): string {
  const messages: Record<string, string> = {
    AUTH_REQUIRED: '请先登录后再编辑。',
    INVALID_CREDENTIALS: '账号或密码错误。',
    VERSION_CONFLICT: '当前行已被别人更新，请刷新后再试。',
    NETWORK_ERROR: '网络连接失败，请稍后重试。',
    INVALID_NAME: '请填写名称。',
    INVALID_REGION: '请选择地区。',
  };

  return messages[code] ?? '操作失败，请检查输入后重试。';
}

export const useCloudStorageTableStore = defineStore('cloudStorageTable', () => {
  const user = ref<AuthUser | null>(null);
  const records = ref<CloudStorageRecord[]>([]);
  const versionsByRecordId = reactive<Record<string, CloudStorageRecordVersion[]>>({});
  const draft = reactive<CloudStorageRecordInput>(createDefaultDraft());
  const editingByRecordId = reactive<Record<string, CloudStorageRecordInput>>({});
  const loading = ref<boolean>(false);
  const saving = ref<boolean>(false);
  const errorCode = ref<string>('');

  const canEdit = computed(() => user.value !== null);
  const errorMessage = computed(() => (errorCode.value ? messageForError(errorCode.value) : ''));

  function setErrorCode(code: string): void {
    errorCode.value = code;
  }

  function clearError(): void {
    errorCode.value = '';
  }

  function applyError(error: unknown): void {
    if (error instanceof CloudStorageApiError) {
      setErrorCode(error.code);
      return;
    }

    setErrorCode('UNKNOWN_ERROR');
  }

  function resetDraft(): void {
    Object.assign(draft, createDefaultDraft());
  }

  function setDraftRegion(region: Region): void {
    const template = getRegionRateTemplate(region);
    draft.region = region;
    draft.cloudCostRate = template.cloudCostRate;
    draft.feeRate = template.feeRate;
    draft.refundRate = template.refundRate;
  }

  async function initialize(): Promise<void> {
    loading.value = true;
    clearError();

    try {
      const [currentUser, nextRecords] = await Promise.all([getCurrentUser(), getRecords()]);
      user.value = currentUser;
      records.value = nextRecords;
    } catch (error) {
      applyError(error);
    } finally {
      loading.value = false;
    }
  }

  async function submitLogin(username: string, password: string): Promise<void> {
    clearError();

    try {
      user.value = await login(username, password);
    } catch (error) {
      applyError(error);
    }
  }

  async function submitLogout(): Promise<void> {
    clearError();

    try {
      await logout();
      user.value = null;
    } catch (error) {
      applyError(error);
    }
  }

  async function submitCreate(): Promise<void> {
    saving.value = true;
    clearError();

    try {
      const record = await createRecord({ ...draft });
      records.value = [record, ...records.value];
      resetDraft();
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  function startEdit(record: CloudStorageRecord): void {
    editingByRecordId[record.id] = {
      name: record.latestVersion.name,
      region: record.latestVersion.region,
      deviceTargetSales: record.latestVersion.deviceTargetSales,
      paidDeviceCount: record.latestVersion.paidDeviceCount,
      deviceSurvivalRate: record.latestVersion.deviceSurvivalRate,
      cloudPrice: record.latestVersion.cloudPrice,
      cloudCostRate: record.latestVersion.cloudCostRate,
      feeRate: record.latestVersion.feeRate,
      refundRate: record.latestVersion.refundRate,
      note: record.latestVersion.note,
    };
  }

  function cancelEdit(recordId: string): void {
    delete editingByRecordId[recordId];
  }

  async function saveOverwrite(record: CloudStorageRecord): Promise<void> {
    const input = editingByRecordId[record.id];

    if (!input) {
      return;
    }

    saving.value = true;
    clearError();

    try {
      const updated = await overwriteRecord(record.id, record.latestVersionId, input);
      records.value = records.value.map((item) => (item.id === updated.id ? updated : item));
      cancelEdit(record.id);
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  async function saveDuplicate(record: CloudStorageRecord): Promise<void> {
    const input = editingByRecordId[record.id];

    if (!input) {
      return;
    }

    saving.value = true;
    clearError();

    try {
      const duplicate = await duplicateRecord(record.id, record.latestVersionId, input);
      records.value = [duplicate, ...records.value];
      cancelEdit(record.id);
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  async function loadVersions(recordId: string): Promise<void> {
    clearError();

    try {
      versionsByRecordId[recordId] = await getRecordVersions(recordId);
    } catch (error) {
      applyError(error);
    }
  }

  return {
    user,
    records,
    versionsByRecordId,
    draft,
    editingByRecordId,
    loading,
    saving,
    canEdit,
    errorMessage,
    setErrorCode,
    clearError,
    setDraftRegion,
    initialize,
    submitLogin,
    submitLogout,
    submitCreate,
    startEdit,
    cancelEdit,
    saveOverwrite,
    saveDuplicate,
    loadVersions,
  };
});
```

- [ ] **Step 4: Verify store tests pass**

Run:

```powershell
npm test -- src/stores/cloudStorageTable.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/stores/cloudStorageTable.ts src/stores/cloudStorageTable.spec.ts
git commit -m "feat: add shared table store"
```

### Task 8: Build Shared Table Components

**Files:**
- Create: `src/components/cloud-storage/MetricCell.vue`
- Create: `src/components/cloud-storage/AuthPanel.vue`
- Create: `src/components/cloud-storage/RecordComposer.vue`
- Create: `src/components/cloud-storage/RecordRowEditor.vue`
- Create: `src/components/cloud-storage/RecordHistoryDrawer.vue`
- Create: `src/components/cloud-storage/RecordTable.vue`
- Create: `src/components/cloud-storage/RecordComposer.spec.ts`
- Create: `src/components/cloud-storage/RecordTable.spec.ts`

- [ ] **Step 1: Write failing component smoke tests**

Create `src/components/cloud-storage/RecordComposer.spec.ts`:

```ts
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import RecordComposer from './RecordComposer.vue';

describe('RecordComposer', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders the add-record form fields', () => {
    const wrapper = mount(RecordComposer);

    expect(wrapper.text()).toContain('新增测算');
    expect(wrapper.text()).toContain('设备目标销量');
    expect(wrapper.text()).toContain('付费设备数量');
    expect(wrapper.text()).toContain('云存单价');
  });
});
```

Create `src/components/cloud-storage/RecordTable.spec.ts`:

```ts
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import RecordTable from './RecordTable.vue';

describe('RecordTable', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders table headings for input and computed columns', () => {
    const wrapper = mount(RecordTable);

    expect(wrapper.text()).toContain('云存营收');
    expect(wrapper.text()).toContain('利润率');
    expect(wrapper.text()).toContain('云存激活率');
    expect(wrapper.text()).toContain('历史');
  });
});
```

- [ ] **Step 2: Run component tests and verify failure**

Run:

```powershell
npm test -- src/components/cloud-storage/RecordComposer.spec.ts src/components/cloud-storage/RecordTable.spec.ts
```

Expected: FAIL because the components do not exist.

- [ ] **Step 3: Create `MetricCell.vue`**

Use `<template>`, `<script setup>`, `<style>` order:

```vue
<template>
  <span :class="['tabular-nums', toneClass]">{{ formattedValue }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  value: number;
  format: 'number' | 'currency' | 'percent';
  warning?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  warning: false,
});

const formattedValue = computed(() => {
  if (props.format === 'percent') {
    return `${(props.value * 100).toFixed(2)}%`;
  }

  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits: props.format === 'currency' ? 2 : 0,
    minimumFractionDigits: props.format === 'currency' ? 2 : 0,
  }).format(props.value);
});

const toneClass = computed(() => {
  if (props.warning) {
    return 'font-semibold text-amber-700';
  }

  if (props.value < 0) {
    return 'font-semibold text-red-700';
  }

  return 'text-slate-900';
});
</script>

<style scoped>
</style>
```

- [ ] **Step 4: Create `AuthPanel.vue`**

Implement username/password login, logout, and read-only status. The component must call `store.submitLogin` and `store.submitLogout`, and must not use `any`.

- [ ] **Step 5: Create `RecordComposer.vue`**

Implement the top add form with typed inputs bound to `store.draft`; region changes call `store.setDraftRegion`. The submit button is disabled when `!store.canEdit` or `store.saving`.

- [ ] **Step 6: Create `RecordRowEditor.vue`**

Implement row edit fields for `CloudStorageRecordInput` and two buttons: `覆盖当前版本` calls `store.saveOverwrite(record)`, `另存为新记录` calls `store.saveDuplicate(record)`.

- [ ] **Step 7: Create `RecordHistoryDrawer.vue`**

Implement a read-only version list. On open, call `store.loadVersions(record.id)`. Display version number, save mode, created time, creator id, cloud revenue, profit, and note.

- [ ] **Step 8: Create `RecordTable.vue`**

Render current records from `store.records`, computed snapshots from `record.latestVersion.computedSnapshot`, `RecordRowEditor` for edit mode, and `RecordHistoryDrawer` for expanded history. Keep table cells dense, right-align numeric values, and allow horizontal scrolling.

- [ ] **Step 9: Verify component tests pass**

Run:

```powershell
npm test -- src/components/cloud-storage/RecordComposer.spec.ts src/components/cloud-storage/RecordTable.spec.ts
```

Expected: PASS.

- [ ] **Step 10: Commit**

```powershell
git add src/components/cloud-storage
git commit -m "feat: build shared table components"
```

### Task 9: Replace The Calculator View With The Shared Workbench

**Files:**
- Modify: `src/views/DeviceCalculatorView.vue`
- Create: `src/views/DeviceCalculatorView.spec.ts`
- Keep: `src/router/index.ts`

- [ ] **Step 1: Write failing view test**

Create `src/views/DeviceCalculatorView.spec.ts`:

```ts
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import DeviceCalculatorView from './DeviceCalculatorView.vue';

describe('DeviceCalculatorView', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders the shared cloud storage table workbench', () => {
    const wrapper = mount(DeviceCalculatorView);

    expect(wrapper.text()).toContain('共享云存测算表');
    expect(wrapper.text()).toContain('公开只读');
    expect(wrapper.text()).toContain('新增测算');
    expect(wrapper.text()).toContain('云存营收');
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run:

```powershell
npm test -- src/views/DeviceCalculatorView.spec.ts
```

Expected: FAIL because the existing view is still the old calculator.

- [ ] **Step 3: Replace `DeviceCalculatorView.vue`**

Use this structure:

```vue
<template>
  <main class="min-h-screen bg-slate-100 text-slate-950">
    <div class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 lg:px-6">
      <header class="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-normal">共享云存测算表</h1>
          <p class="mt-1 text-sm text-slate-600">公开只读，登录后可新增、覆盖版本或另存为新记录。</p>
        </div>
        <AuthPanel />
      </header>

      <p v-if="store.errorMessage" class="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {{ store.errorMessage }}
      </p>

      <RecordComposer />
      <RecordTable />
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import AuthPanel from '@/components/cloud-storage/AuthPanel.vue';
import RecordComposer from '@/components/cloud-storage/RecordComposer.vue';
import RecordTable from '@/components/cloud-storage/RecordTable.vue';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';

const store = useCloudStorageTableStore();

onMounted(() => {
  void store.initialize();
});
</script>

<style scoped>
</style>
```

- [ ] **Step 4: Verify view test passes**

Run:

```powershell
npm test -- src/views/DeviceCalculatorView.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/views/DeviceCalculatorView.vue src/views/DeviceCalculatorView.spec.ts
git commit -m "feat: replace calculator with shared table workbench"
```

### Task 10: Final Verification And Manual Run

**Files:**
- Modify: files touched by lint, typecheck, or manual UI fixes

- [ ] **Step 1: Run all unit and component tests**

Run:

```powershell
npm test
```

Expected: PASS for domain, backend repository, API, store, components, and view tests.

- [ ] **Step 2: Run lint**

Run:

```powershell
npm run lint
```

Expected: PASS with no warnings.

- [ ] **Step 3: Run full build**

Run:

```powershell
npm run build
```

Expected: PASS for Vue typecheck, Vite build, and server TypeScript build.

- [ ] **Step 4: Start the API**

Run:

```powershell
npm run api:dev
```

Expected: terminal prints `Cloud storage table API listening on http://localhost:4174`.

- [ ] **Step 5: Start the frontend in another terminal**

Run:

```powershell
npm run dev
```

Expected: Vite prints a localhost URL, normally `http://localhost:5173/`.

- [ ] **Step 6: Manual browser verification**

Open the Vite URL and verify:

- Anonymous users see the table and cannot edit.
- Login with `admin` / `admin123` succeeds in development.
- Creating a domestic record prefilled with 55%, 0.5%, and 2% produces correct revenue, cost, profit, and margin.
- Creating an overseas record prefilled with 71%, 16%, and 1% produces correct revenue, cost, profit, and margin.
- Editing a row with `覆盖当前版本` updates the visible row and adds a history version.
- Editing a row with `另存为新记录` creates a second visible row and leaves the original row unchanged.
- A stale edit returns the version conflict message.

- [ ] **Step 7: Commit verification fixes**

```powershell
git add src server package.json package-lock.json vite.config.ts tsconfig.server.json
git commit -m "chore: verify shared cloud storage table"
```
