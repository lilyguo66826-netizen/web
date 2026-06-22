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
