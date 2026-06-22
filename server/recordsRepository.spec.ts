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
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get('admin') as {
    id: string;
  };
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
    expect(listRecordVersions(db, record.id).map((version) => version.versionNumber)).toEqual([
      2, 1,
    ]);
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
      name: 'A updated',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 110,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: 'first edit',
    });

    expect(() =>
      overwriteRecord(db, userId, record.id, record.latestVersion.id, {
        name: 'A stale',
        region: 'domestic',
        deviceTargetSales: 1000,
        paidDeviceCount: 120,
        deviceSurvivalRate: 0.8,
        cloudPrice: 10,
        cloudCostRate: 0.55,
        feeRate: 0.005,
        refundRate: 0.02,
        note: 'stale edit',
      }),
    ).toThrow('VERSION_CONFLICT');
  });
});
