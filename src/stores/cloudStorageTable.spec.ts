import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getRegionRateTemplate, type CloudStorageRecord } from '@/domain/cloudStorageMetrics';
import * as api from '@/services/cloudStorageApi';
import { useCloudStorageTableStore } from './cloudStorageTable';

function createRecord(id: string): CloudStorageRecord {
  return {
    id,
    latestVersionId: `${id}_version`,
    createdBy: 'usr_admin',
    createdAt: '2026-06-22T00:00:00.000Z',
    updatedAt: '2026-06-22T00:00:00.000Z',
    latestVersion: {
      id: `${id}_version`,
      recordId: id,
      versionNumber: 1,
      name: '国内基准',
      region: 'domestic',
      deviceTargetSales: 1000,
      paidDeviceCount: 100,
      deviceSurvivalRate: 0.8,
      cloudPrice: 10,
      cloudCostRate: 0.55,
      feeRate: 0.005,
      refundRate: 0.02,
      note: '',
      computedSnapshot: {
        cloudRevenue: 1000,
        deviceActivationRate: 0.1,
        survivingDeviceCount: 800,
        cloudActivationRate: 0.125,
        cloudCost: 550,
        feeCost: 5,
        refundCost: 20,
        totalCost: 575,
        profit: 425,
        profitMargin: 0.425,
        hasCloudActivationAnomaly: false,
      },
      createdBy: 'usr_admin',
      createdAt: '2026-06-22T00:00:00.000Z',
      saveMode: 'create',
    },
  };
}

describe('useCloudStorageTableStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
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

  it('loads current user and records during initialization', async () => {
    const record = createRecord('rec_1');
    vi.spyOn(api, 'getCurrentUser').mockResolvedValue({ id: 'usr_admin', username: 'admin' });
    vi.spyOn(api, 'getRecords').mockResolvedValue([record]);
    const store = useCloudStorageTableStore();

    await store.initialize();

    expect(store.user?.username).toBe('admin');
    expect(store.records).toEqual([record]);
  });

  it('creates records and resets the draft', async () => {
    const record = createRecord('rec_1');
    vi.spyOn(api, 'createRecord').mockResolvedValue(record);
    const store = useCloudStorageTableStore();
    store.draft.name = '国内基准';
    store.draft.deviceTargetSales = 1000;

    await store.submitCreate();

    expect(store.records).toEqual([record]);
    expect(store.draft.name).toBe('');
    expect(store.draft.deviceTargetSales).toBe(0);
  });
});
