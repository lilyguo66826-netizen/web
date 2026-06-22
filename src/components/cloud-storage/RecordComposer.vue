<template>
  <section class="border border-slate-200 bg-white">
    <form
      class="grid gap-3 p-4"
      @submit.prevent="handleSubmit"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-base font-semibold text-slate-950">
          新增测算
        </h2>
        <button
          class="h-9 rounded bg-sky-700 px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          :disabled="!store.canEdit || store.saving"
          type="submit"
        >
          新增记录
        </button>
      </div>

      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <label class="field xl:col-span-2">
          名称
          <input
            v-model.trim="store.draft.name"
            :disabled="!store.canEdit"
            class="input"
            type="text"
          />
        </label>

        <label class="field">
          地区
          <select
            v-model="store.draft.region"
            :disabled="!store.canEdit"
            class="input"
            @change="handleRegionChange"
          >
            <option value="domestic">国内</option>
            <option value="overseas">国外</option>
          </select>
        </label>

        <label class="field">
          设备目标销量
          <input
            v-model.number="store.draft.deviceTargetSales"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            type="number"
          />
        </label>

        <label class="field">
          付费设备数量
          <input
            v-model.number="store.draft.paidDeviceCount"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            type="number"
          />
        </label>

        <label class="field">
          云存单价
          <input
            v-model.number="store.draft.cloudPrice"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            step="0.01"
            type="number"
          />
        </label>

        <label class="field">
          设备存活率 %
          <input
            v-model.number="deviceSurvivalPercent"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            step="0.01"
            type="number"
          />
        </label>

        <label class="field">
          云存成本率 %
          <input
            v-model.number="cloudCostPercent"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            step="0.01"
            type="number"
          />
        </label>

        <label class="field">
          手续费率 %
          <input
            v-model.number="feePercent"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            step="0.01"
            type="number"
          />
        </label>

        <label class="field">
          退款率 %
          <input
            v-model.number="refundPercent"
            :disabled="!store.canEdit"
            class="input"
            min="0"
            step="0.01"
            type="number"
          />
        </label>

        <label class="field xl:col-span-2">
          备注
          <input
            v-model.trim="store.draft.note"
            :disabled="!store.canEdit"
            class="input"
            type="text"
          />
        </label>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { type Region } from '@/domain/cloudStorageMetrics';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';

const store = useCloudStorageTableStore();

const deviceSurvivalPercent = computed<number>({
  get: () => store.draft.deviceSurvivalRate * 100,
  set: (value) => {
    store.draft.deviceSurvivalRate = Number(value) / 100;
  },
});

const cloudCostPercent = computed<number>({
  get: () => store.draft.cloudCostRate * 100,
  set: (value) => {
    store.draft.cloudCostRate = Number(value) / 100;
  },
});

const feePercent = computed<number>({
  get: () => store.draft.feeRate * 100,
  set: (value) => {
    store.draft.feeRate = Number(value) / 100;
  },
});

const refundPercent = computed<number>({
  get: () => store.draft.refundRate * 100,
  set: (value) => {
    store.draft.refundRate = Number(value) / 100;
  },
});

function handleRegionChange(event: Event): void {
  store.setDraftRegion((event.target as HTMLSelectElement).value as Region);
}

async function handleSubmit(): Promise<void> {
  await store.submitCreate();
}
</script>

<style scoped>
.field {
  @apply flex flex-col gap-1 text-xs font-medium text-slate-600;
}

.input {
  @apply h-9 rounded border border-slate-300 bg-white px-2 text-sm text-slate-950 outline-none focus:border-sky-500 disabled:bg-slate-100 disabled:text-slate-500;
}
</style>
