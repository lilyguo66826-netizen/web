<template>
  <tr>
    <td
      colspan="18"
      class="border-t border-slate-200 bg-slate-50 px-4 py-3"
    >
      <div class="grid gap-2">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800">
            历史版本
          </h3>
          <span class="text-xs text-slate-500">{{ versions.length }} 个版本</span>
        </div>

        <div
          v-if="versions.length === 0"
          class="text-sm text-slate-500"
        >
          暂无历史版本
        </div>

        <div
          v-else
          class="overflow-x-auto"
        >
          <table class="min-w-full border border-slate-200 bg-white text-xs">
            <thead class="bg-slate-100 text-slate-600">
              <tr>
                <th class="history-heading">
                  版本
                </th>
                <th class="history-heading">
                  模式
                </th>
                <th class="history-heading">
                  名称
                </th>
                <th class="history-heading">
                  云存营收
                </th>
                <th class="history-heading">
                  利润
                </th>
                <th class="history-heading">
                  利润率
                </th>
                <th class="history-heading">
                  创建人
                </th>
                <th class="history-heading">
                  时间
                </th>
                <th class="history-heading">
                  备注
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="version in versions"
                :key="version.id"
                class="border-t border-slate-200"
              >
                <td class="history-cell text-center">
                  v{{ version.versionNumber }}
                </td>
                <td class="history-cell text-center">
                  {{ saveModeLabel(version.saveMode) }}
                </td>
                <td class="history-cell">
                  {{ version.name }}
                </td>
                <td class="history-cell text-right">
                  <MetricCell
                    :value="version.computedSnapshot.cloudRevenue"
                    format="currency"
                  />
                </td>
                <td class="history-cell text-right">
                  <MetricCell
                    :value="version.computedSnapshot.profit"
                    format="currency"
                  />
                </td>
                <td class="history-cell text-right">
                  <MetricCell
                    :value="version.computedSnapshot.profitMargin"
                    format="percent"
                  />
                </td>
                <td class="history-cell">
                  {{ version.createdBy }}
                </td>
                <td class="history-cell">
                  {{ formatDate(version.createdAt) }}
                </td>
                <td class="history-cell">
                  {{ version.note }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </td>
  </tr>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { type CloudStorageRecord, type SaveMode } from '@/domain/cloudStorageMetrics';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';
import MetricCell from './MetricCell.vue';

interface Props {
  record: CloudStorageRecord;
}

const props = defineProps<Props>();
const store = useCloudStorageTableStore();
const versions = computed(() => store.versionsByRecordId[props.record.id] ?? []);

onMounted(() => {
  void store.loadVersions(props.record.id);
});

function saveModeLabel(mode: SaveMode): string {
  const labels: Record<SaveMode, string> = {
    create: '创建',
    overwrite: '覆盖',
    duplicate: '另存',
  };

  return labels[mode];
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}
</script>

<style scoped>
.history-heading {
  @apply whitespace-nowrap border-r border-slate-200 px-2 py-2 text-left font-medium;
}

.history-cell {
  @apply whitespace-nowrap border-r border-slate-200 px-2 py-2 text-slate-700;
}
</style>
