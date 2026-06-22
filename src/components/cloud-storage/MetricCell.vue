<template>
  <span :class="['tabular-nums', toneClass]">{{ formattedValue }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  value: number;
  format: 'number' | 'currency' | 'percent';
  warning?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  warning: false,
});

const formattedValue = computed(() => {
  if (props.format === 'percent') {
    return `${(props.value * 100).toFixed(2)}%`;
  }

  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits: props.format === 'currency' ? 2 : 0,
    minimumFractionDigits: props.format === 'currency' ? 2 : 0,
  }).format(props.value);
});

const toneClass = computed(() => {
  if (props.warning) {
    return 'font-semibold text-amber-700';
  }

  if (props.value < 0) {
    return 'font-semibold text-red-700';
  }

  return 'text-slate-900';
});
</script>

<style scoped>
</style>
