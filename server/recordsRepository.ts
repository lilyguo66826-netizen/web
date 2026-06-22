import type { AppDatabase } from './db.js';
import { createId } from './security.js';
import {
  calculateCloudStorageMetrics,
  normalizeRecordInput,
  type CloudStorageRecord,
  type CloudStorageRecordInput,
  type CloudStorageRecordVersion,
  type Region,
  type SaveMode,
} from '../src/domain/cloudStorageMetrics.js';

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

function getVersionRow(db: AppDatabase, versionId: string): VersionRow {
  const row = db.prepare('SELECT * FROM record_versions WHERE id = ?').get(versionId) as
    | VersionRow
    | undefined;

  if (!row) {
    throw new Error('RECORD_NOT_FOUND');
  }

  return row;
}

function getRecordRow(db: AppDatabase, recordId: string): RecordRow {
  const row = db.prepare('SELECT * FROM records WHERE id = ?').get(recordId) as
    | RecordRow
    | undefined;

  if (!row) {
    throw new Error('RECORD_NOT_FOUND');
  }

  return row;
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

  return mapVersion(getVersionRow(db, versionId));
}

export function listRecords(db: AppDatabase): CloudStorageRecord[] {
  const rows = db
    .prepare(
      `
        SELECT records.*
        FROM records
        JOIN record_versions ON record_versions.id = records.latest_version_id
        ORDER BY records.updated_at DESC
      `,
    )
    .all() as RecordRow[];

  return rows.map((recordRow) => {
    const versionRow = getVersionRow(db, recordRow.latest_version_id);
    return mapRecord(recordRow, versionRow);
  });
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
    const versionId = createId('ver');
    const createdAt = new Date().toISOString();
    const normalized = normalizeRecordInput(input);
    const computedSnapshot = calculateCloudStorageMetrics(normalized);

    db.prepare(
      `
        INSERT INTO records (id, latest_version_id, created_by, created_at, updated_at)
        VALUES (@id, @latestVersionId, @createdBy, @createdAt, @updatedAt)
      `,
    ).run({
      id: recordId,
      latestVersionId: versionId,
      createdBy: userId,
      createdAt,
      updatedAt: createdAt,
    });

    db.prepare(
      `
        INSERT INTO record_versions (
          id, record_id, version_number, name, region, device_target_sales,
          paid_device_count, device_survival_rate, cloud_price, cloud_cost_rate,
          fee_rate, refund_rate, note, computed_snapshot, created_by, created_at, save_mode
        )
        VALUES (
          @id, @recordId, 1, @name, @region, @deviceTargetSales,
          @paidDeviceCount, @deviceSurvivalRate, @cloudPrice, @cloudCostRate,
          @feeRate, @refundRate, @note, @computedSnapshot, @createdBy, @createdAt, 'create'
        )
      `,
    ).run({
      id: versionId,
      recordId,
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
    });

    return mapRecord(getRecordRow(db, recordId), getVersionRow(db, versionId));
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
    const current = getRecordRow(db, recordId);

    if (current.latest_version_id !== expectedLatestVersionId) {
      throw new Error('VERSION_CONFLICT');
    }

    const currentVersion = getVersionRow(db, current.latest_version_id);
    const nextVersionNumber = currentVersion.version_number + 1;
    const version = insertVersion(db, recordId, userId, nextVersionNumber, 'overwrite', input);

    db.prepare('UPDATE records SET latest_version_id = ?, updated_at = ? WHERE id = ?').run(
      version.id,
      version.createdAt,
      recordId,
    );

    return mapRecord(getRecordRow(db, recordId), getVersionRow(db, version.id));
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
  const source = getRecordRow(db, sourceRecordId);

  if (source.latest_version_id !== expectedLatestVersionId) {
    throw new Error('VERSION_CONFLICT');
  }

  const transaction = db.transaction(() => {
    const recordId = createId('rec');
    const createdAt = new Date().toISOString();
    const versionId = createId('ver');
    const normalized = normalizeRecordInput(input);
    const computedSnapshot = calculateCloudStorageMetrics(normalized);

    db.prepare(
      `
        INSERT INTO records (id, latest_version_id, created_by, created_at, updated_at)
        VALUES (@id, @latestVersionId, @createdBy, @createdAt, @updatedAt)
      `,
    ).run({
      id: recordId,
      latestVersionId: versionId,
      createdBy: userId,
      createdAt,
      updatedAt: createdAt,
    });

    db.prepare(
      `
        INSERT INTO record_versions (
          id, record_id, version_number, name, region, device_target_sales,
          paid_device_count, device_survival_rate, cloud_price, cloud_cost_rate,
          fee_rate, refund_rate, note, computed_snapshot, created_by, created_at, save_mode
        )
        VALUES (
          @id, @recordId, 1, @name, @region, @deviceTargetSales,
          @paidDeviceCount, @deviceSurvivalRate, @cloudPrice, @cloudCostRate,
          @feeRate, @refundRate, @note, @computedSnapshot, @createdBy, @createdAt, 'duplicate'
        )
      `,
    ).run({
      id: versionId,
      recordId,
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
    });

    return mapRecord(getRecordRow(db, recordId), getVersionRow(db, versionId));
  });

  return transaction();
}
