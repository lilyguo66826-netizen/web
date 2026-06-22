<template>
  <main class="min-h-screen bg-slate-100 text-slate-950">
    <div class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 lg:px-6">
      <header class="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <h1 class="text-2xl font-semibold tracking-normal">
              共享云存测算表
            </h1>
            <span class="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
              公开只读
            </span>
          </div>
          <p class="text-sm text-slate-600">
            登录后可新增、覆盖当前版本或另存为新记录，旧版本会保留在历史中。
          </p>
        </div>
        <AuthPanel />
      </header>

      <p
        v-if="store.errorMessage"
        class="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
      >
        {{ store.errorMessage }}
      </p>

      <RecordComposer />
      <RecordTable />
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import AuthPanel from '@/components/cloud-storage/AuthPanel.vue';
import RecordComposer from '@/components/cloud-storage/RecordComposer.vue';
import RecordTable from '@/components/cloud-storage/RecordTable.vue';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';

const store = useCloudStorageTableStore();

onMounted(() => {
  void store.initialize();
});
</script>

<style scoped>
</style>
