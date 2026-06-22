import { describe, expect, it } from 'vitest';
import { calculateDeviceMetrics } from './calculateDeviceMetrics';

describe('calculateDeviceMetrics', () => {
  it('computes metrics from valid inputs', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 10,
      unitCost: 20,
      targetRevenue: 500,
      deviceModel: 'X-100',
    });

    expect(result.totalCost).toBe(200);
    expect(result.profit).toBe(300);
    expect(result.conversionRate).toBe(0.02);
    expect(result.survivalRate).toBe(0.6);
    expect(result.deviceModel).toBe('X-100');
  });

  it('avoids division by zero when target revenue is zero', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 10,
      unitCost: 20,
      targetRevenue: 0,
      deviceModel: 'X-100',
    });

    expect(result.conversionRate).toBe(0);
    expect(result.survivalRate).toBe(0);
  });

  it('clamps negative values to zero before calculating', () => {
    const result = calculateDeviceMetrics({
      deviceSales: -10,
      unitCost: -20,
      targetRevenue: -500,
      deviceModel: 'X-100',
    });

    expect(result.totalCost).toBe(0);
    expect(result.profit).toBe(0);
    expect(result.conversionRate).toBe(0);
    expect(result.survivalRate).toBe(0);
  });

  it('treats empty values as zero', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 0,
      unitCost: 0,
      targetRevenue: 0,
      deviceModel: '',
    });

    expect(result.totalCost).toBe(0);
    expect(result.profit).toBe(0);
  });
});
