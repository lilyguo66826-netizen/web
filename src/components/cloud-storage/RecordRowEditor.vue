<template>
  <tr
    v-if="input"
    class="bg-sky-50 align-top"
  >
    <td class="sticky left-0 z-10 min-w-[160px] border-r border-slate-200 bg-sky-50 px-2 py-2">
      <div class="flex flex-col gap-2">
        <button
          class="primary-action"
          type="button"
          @click="saveOverwrite"
        >
          覆盖当前版本
        </button>
        <button
          class="secondary-action"
          type="button"
          @click="saveDuplicate"
        >
          另存为新记录
        </button>
        <button
          class="secondary-action"
          type="button"
          @click="store.cancelEdit(record.id)"
        >
          取消
        </button>
      </div>
    </td>
    <td class="cell min-w-[160px]">
      <input
        v-model.trim="input.name"
        class="table-input"
        type="text"
      />
    </td>
    <td class="cell min-w-[96px]">
      <select
        v-model="input.region"
        class="table-input"
        @change="handleRegionChange"
      >
        <option value="domestic">
          国内
        </option>
        <option value="overseas">
          国外
        </option>
      </select>
    </td>
    <td class="cell">
      <input
        v-model.number="input.deviceTargetSales"
        class="table-input"
        min="0"
        type="number"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="input.paidDeviceCount"
        class="table-input"
        min="0"
        type="number"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.deviceActivationRate"
        format="percent"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="deviceSurvivalPercent"
        class="table-input"
        min="0"
        step="0.01"
        type="number"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.survivingDeviceCount"
        format="number"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="input.cloudPrice"
        class="table-input"
        min="0"
        step="0.01"
        type="number"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.cloudRevenue"
        format="currency"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="cloudCostPercent"
        class="table-input"
        min="0"
        step="0.01"
        type="number"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="feePercent"
        class="table-input"
        min="0"
        step="0.01"
        type="number"
      />
    </td>
    <td class="cell">
      <input
        v-model.number="refundPercent"
        class="table-input"
        min="0"
        step="0.01"
        type="number"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.totalCost"
        format="currency"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.profit"
        format="currency"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.profitMargin"
        format="percent"
      />
    </td>
    <td class="metric-cell">
      <MetricCell
        :value="metrics.cloudActivationRate"
        format="percent"
        :warning="metrics.hasCloudActivationAnomaly"
      />
    </td>
    <td class="cell text-center text-slate-500">
      编辑中
    </td>
  </tr>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  calculateCloudStorageMetrics,
  type CloudStorageRecord,
  type Region,
} from '@/domain/cloudStorageMetrics';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';
import MetricCell from './MetricCell.vue';

interface Props {
  record: CloudStorageRecord;
}

const props = defineProps<Props>();
const store = useCloudStorageTableStore();
const input = computed(() => store.editingByRecordId[props.record.id]);
const metrics = computed(() => calculateCloudStorageMetrics(input.value));

const deviceSurvivalPercent = computed<number>({
  get: () => input.value.deviceSurvivalRate * 100,
  set: (value) => {
    input.value.deviceSurvivalRate = Number(value) / 100;
  },
});

const cloudCostPercent = computed<number>({
  get: () => input.value.cloudCostRate * 100,
  set: (value) => {
    input.value.cloudCostRate = Number(value) / 100;
  },
});

const feePercent = computed<number>({
  get: () => input.value.feeRate * 100,
  set: (value) => {
    input.value.feeRate = Number(value) / 100;
  },
});

const refundPercent = computed<number>({
  get: () => input.value.refundRate * 100,
  set: (value) => {
    input.value.refundRate = Number(value) / 100;
  },
});

function handleRegionChange(event: Event): void {
  store.setEditRegion(props.record.id, (event.target as HTMLSelectElement).value as Region);
}

async function saveOverwrite(): Promise<void> {
  await store.saveOverwrite(props.record);
}

async function saveDuplicate(): Promise<void> {
  await store.saveDuplicate(props.record);
}
</script>

<style scoped>
.cell {
  @apply min-w-[112px] border-r border-slate-200 px-2 py-2;
}

.metric-cell {
  @apply min-w-[120px] border-r border-slate-200 px-2 py-2 text-right;
}

.table-input {
  @apply h-8 w-full rounded border border-slate-300 bg-white px-2 text-right text-sm outline-none focus:border-sky-500;
}

.primary-action {
  @apply rounded bg-sky-700 px-2 py-1 text-xs font-medium text-white disabled:bg-slate-300;
}

.secondary-action {
  @apply rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700;
}
</style>
