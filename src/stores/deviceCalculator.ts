import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useDeviceCalculatorStore = defineStore('deviceCalculator', () => {
  const deviceSales = ref<number>(0);
  const unitCost = ref<number>(0);
  const targetRevenue = ref<number>(0);
  const deviceModel = ref<string>('');

  return {
    deviceSales,
    unitCost,
    targetRevenue,
    deviceModel,
  };
});
