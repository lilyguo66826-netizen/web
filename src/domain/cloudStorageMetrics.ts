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
  const normalized = normalizeNumber(value);

  if (normalized > 1) {
    return normalized / 100;
  }

  return normalized;
}

function divideOrZero(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0;
  }

  return numerator / denominator;
}

export function normalizeRecordInput(
  input: CloudStorageRecordInput,
): CloudStorageRecordInput {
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

export function calculateCloudStorageMetrics(
  input: CloudStorageRecordInput,
): CloudStorageMetrics {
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
