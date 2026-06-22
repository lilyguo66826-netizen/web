<template>
  <section class="min-w-[280px]">
    <form
      v-if="!store.user"
      class="flex flex-wrap items-end gap-2"
      @submit.prevent="handleLogin"
    >
      <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
        账号
        <input
          v-model.trim="username"
          class="h-9 w-28 rounded border border-slate-300 bg-white px-2 text-sm text-slate-950 outline-none focus:border-sky-500"
          autocomplete="username"
          type="text"
        />
      </label>
      <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
        密码
        <input
          v-model="password"
          class="h-9 w-32 rounded border border-slate-300 bg-white px-2 text-sm text-slate-950 outline-none focus:border-sky-500"
          autocomplete="current-password"
          type="password"
        />
      </label>
      <button
        class="h-9 rounded bg-slate-950 px-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-300"
        :disabled="loggingIn || !username || !password"
        type="submit"
      >
        登录
      </button>
    </form>

    <div
      v-else
      class="flex items-center justify-end gap-3 text-sm"
    >
      <span class="font-medium text-slate-700">{{ store.user.username }}</span>
      <button
        class="h-9 rounded border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:border-slate-400"
        type="button"
        @click="handleLogout"
      >
        退出
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useCloudStorageTableStore } from '@/stores/cloudStorageTable';

const store = useCloudStorageTableStore();
const username = ref<string>('admin');
const password = ref<string>('');
const loggingIn = ref<boolean>(false);

async function handleLogin(): Promise<void> {
  loggingIn.value = true;

  try {
    await store.submitLogin(username.value, password.value);

    if (store.user) {
      password.value = '';
    }
  } finally {
    loggingIn.value = false;
  }
}

async function handleLogout(): Promise<void> {
  await store.submitLogout();
}
</script>

<style scoped>
</style>
