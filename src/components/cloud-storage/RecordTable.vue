<template>
  <section class="border border-slate-200 bg-white">
    <div class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
      <h2 class="text-base font-semibold text-slate-950">
        共享云存测算表
      </h2>
      <span class="text-xs text-slate-500">{{ store.records.length }} 条记录</span>
    </div>

    <div class="overflow-x-auto">
      <table class="min-w-[1840px] border-collapse text-sm">
        <thead class="bg-slate-100 text-xs font-semibold text-slate-600">
          <tr>
            <th class="sticky left-0 z-20 border-r border-slate-200 bg-slate-100 px-2 py-2 text-left">
              操作
            </th>
            <th class="heading">
              名称
            </th>
            <th class="heading">
              地区
            </th>
            <th class="heading">
              设备目标销量
            </th>
            <th class="heading">
              付费设备数量
            </th>
            <th class="heading">
              设备激活率
            </th>
            <th class="heading">
              设备存活率
            </th>
            <th class="heading">
              存活设备数
            </th>
            <th class="heading">
              云存单价
            </th>
            <th class="heading">
              云存营收
            </th>
            <th class="heading">
              云存成本率
            </th>
            <th class="heading">
              手续费率
            </th>
            <th class="heading">
              退款率
            </th>
            <th class="heading">
              总成本
            </th>
            <th class="heading">
              利润
            </th>
            <th class="heading">
              利润率
            </th>
            <th class="heading">
              云存激活率
            </th>
            <th class="heading">
              历史
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="store.records.length === 0">
            <td
              colspan="18"
              class="px-4 py-8 text-center text-sm text-slate-500"
            >
              暂无记录
            </td>
          </tr>

          <template
            v-for="record in store.records"
            :key="record.id"
          >
            <RecordRowEditor
              v-if="store.editingByRecordId[record.id]"
              :record="record"
            />

            <tr
              v-else
              class="border-t border-slate-200 hover:bg-slate-50"
            >
              <td class="sticky left-0 z-10 border-r border-slate-200 bg-white px-2 py-2">
                <div class="flex min-w-[120px] gap-2">
                  <button
                    class="table-button"
                    :disabled="!store.canEdit"
                    type="button"
                    @click="store.startEdit(record)"
                  >
                    编辑
                  </button>
                  <button
                    class="table-button"
                    type="button"
                    @click="toggleHistory(record.id)"
                  >
                    历史
                  </button>
                </div>
              </td>
              <td class="body-cell min-w-[160px] text-left font-medium">
                {{ record.latestVersion.name }}
              </td>
              <td class="body-cell text-center">
                {{ regionLabel(record.latestVersion.region) }}
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.deviceTargetSales"
                  format="number"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.paidDeviceCount"
                  format="number"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.deviceActivationRate"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.deviceSurvivalRate"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.survivingDeviceCount"
                  format="number"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.cloudPrice"
                  format="currency"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.cloudRevenue"
                  format="currency"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.cloudCostRate"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.feeRate"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.refundRate"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.totalCost"
                  format="currency"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.profit"
                  format="currency"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.profitMargin"
                  format="percent"
                />
              </td>
              <td class="body-cell">
                <MetricCell
                  :value="record.latestVersion.computedSnapshot.cloudActivationRate"
                  format="percent"
                  :warning="record.latestVersion.computedSnapshot.hasCloudActivationAnomaly"
                />
              </td>
              <td class="body-cell text-center">
                v{{ record.latestVersion.versionNumber }}
              </td>
            </tr>

            <RecordHistoryDrawer
              v-if="expandedRecordIds[record.id]"
              :record="record"
            />
          </template>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { type Region } from '@/domain/cloudStorageMetrics';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';
import MetricCell from './MetricCell.vue';
import RecordHistoryDrawer from './RecordHistoryDrawer.vue';
import RecordRowEditor from './RecordRowEditor.vue';

const store = useCloudStorageTableStore();
const expandedRecordIds = reactive<Record<string, boolean>>({});

function toggleHistory(recordId: string): void {
  expandedRecordIds[recordId] = !expandedRecordIds[recordId];
}

function regionLabel(region: Region): string {
  return region === 'domestic' ? '国内' : '国外';
}
</script>

<style scoped>
.heading {
  @apply min-w-[112px] whitespace-nowrap border-r border-slate-200 px-2 py-2 text-right;
}

.body-cell {
  @apply whitespace-nowrap border-r border-slate-200 px-2 py-2 text-right tabular-nums;
}

.table-button {
  @apply rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400;
}
</style>
