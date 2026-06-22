import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useDeviceCalculatorStore } from './deviceCalculator';

describe('useDeviceCalculatorStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('stores editable calculator inputs', () => {
    const store = useDeviceCalculatorStore();

    store.deviceSales = 12;
    store.unitCost = 50;
    store.targetRevenue = 1000;
    store.deviceModel = 'M-200';

    expect(store.deviceSales).toBe(12);
    expect(store.unitCost).toBe(50);
    expect(store.targetRevenue).toBe(1000);
    expect(store.deviceModel).toBe('M-200');
  });
});
