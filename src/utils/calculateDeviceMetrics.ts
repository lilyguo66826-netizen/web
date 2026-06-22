export interface DeviceMetricInput {
  deviceSales: number;
  unitCost: number;
  targetRevenue: number;
  deviceModel: string;
}

export interface DeviceMetricResult {
  totalCost: number;
  profit: number;
  conversionRate: number;
  survivalRate: number;
  deviceModel: string;
}

export function calculateDeviceMetrics(input: DeviceMetricInput): DeviceMetricResult {
  const deviceSales = Math.max(0, input.deviceSales);
  const unitCost = Math.max(0, input.unitCost);
  const targetRevenue = Math.max(0, input.targetRevenue);
  const totalCost = deviceSales * unitCost;
  const profit = targetRevenue - totalCost;
  const conversionRate = targetRevenue === 0 ? 0 : deviceSales / targetRevenue;
  const survivalRate = targetRevenue === 0 ? 0 : profit / targetRevenue;

  return {
    totalCost,
    profit,
    conversionRate,
    survivalRate,
    deviceModel: input.deviceModel,
  };
}
