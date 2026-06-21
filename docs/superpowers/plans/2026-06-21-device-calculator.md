# Device Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page Vue 3 calculator that accepts device sales, unit cost, target revenue, and device model, then computes and displays total cost, profit, conversion rate, survival rate, and the model in real time.

**Architecture:** Keep the feature small and split responsibilities cleanly: first scaffold the missing Vue/Vite app shell for this empty repository, then let a Vue view own the form and result UI, a Pinia setup store hold user input, and a pure utility function perform the metric calculations. Route entry stays lazy-loaded so the app boots cleanly, and tests focus first on the calculation utility because that is the only business logic with real risk.

**Tech Stack:** Vue 3 Composition API, TypeScript, Pinia setup store, Vue Router lazy loading, Vite, Vitest.

---

### Task 0: Scaffold the Vue 3 app, tooling, and test harness

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `tailwind.config.ts`
- Create: `postcss.config.cjs`
- Create: `eslint.config.js`
- Create: `prettier.config.cjs`
- Create: `src/main.ts`
- Create: `src/App.vue`
- Create: `src/styles/main.css`
- Create: `src/env.d.ts`

- [ ] **Step 1: Write the failing scaffold check**

Run the project bootstrap check from the repository root:

```bash
npm run build
```

Expected: the command fails because the repo does not yet have a Vue app scaffold or build scripts.

- [ ] **Step 2: Create the minimal Vue + Vite + Tailwind scaffold**

Use the Vite Vue TypeScript template as the starting point, then add Tailwind, Vitest, Vue Test Utils, ESLint, and Prettier wiring so the later feature tasks have a working base.

```bash
npm create vite@latest . -- --template vue-ts
npm install
npm install -D tailwindcss postcss autoprefixer vitest jsdom @vue/test-utils @vue/eslint-config-prettier @vitejs/plugin-vue eslint prettier
npx tailwindcss init -p
```

Create `src/main.ts`, `src/App.vue`, and `src/styles/main.css` so the app boots a blank Vue shell with Tailwind loaded.

- [ ] **Step 3: Run the build check again**

Run:

```bash
npm run build
```

Expected: the build succeeds with the scaffold in place.

- [ ] **Step 4: Commit**

```bash
git add package.json index.html vite.config.ts tsconfig.json tsconfig.node.json tailwind.config.ts postcss.config.cjs eslint.config.js prettier.config.cjs src/main.ts src/App.vue src/styles/main.css src/env.d.ts
git commit -m "feat: scaffold vue app"
```

### Task 1: Wire the app shell and add the calculator route

**Files:**
- Modify: `src/main.ts`
- Modify: `src/App.vue`
- Modify: `src/router/index.ts`
- Create: `src/views/DeviceCalculatorView.vue`
- Test: `src/router/index.ts` route resolution via app startup or route unit test if the repo already has router tests

- [ ] **Step 1: Write the failing test or check**

If there is already a router test setup, add this assertion so the new route must exist and be lazy-loaded:

```ts
import { describe, it, expect } from 'vitest';
import { routes } from '@/router';

describe('router', () => {
  it('lazy-loads the device calculator view', () => {
    const homeRoute = routes.find((route) => route.path === '/');
    expect(homeRoute?.component).toBeTypeOf('function');
  });
});
```

If the repo has no router test harness yet, verify the app boot path after the route is added by running the dev server and checking the page loads the new view.

- [ ] **Step 2: Run the test or app check to verify it fails**

Run the existing test command or app startup command used by the project.
Expected: the route assertion fails, or the app has no calculator view yet.

- [ ] **Step 3: Write the minimal route and view shell**

```ts
// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router';

export const routes = [
  {
    path: '/',
    name: 'device-calculator',
    component: () => import('@/views/DeviceCalculatorView.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
```

```vue
<!-- src/views/DeviceCalculatorView.vue -->
<template>
  <main>Device calculator</main>
</template>

<script setup lang="ts">
</script>

<style scoped>
</style>
```

- [ ] **Step 4: Run the test or app check to verify it passes**

Run the same command from Step 2.
Expected: the route is lazy-loaded and the app opens the new view shell.

- [ ] **Step 5: Commit**

```bash
git add src/router/index.ts src/views/DeviceCalculatorView.vue
git commit -m "feat: add calculator route shell"
```

### Task 2: Add the calculation utility and its unit tests

**Files:**
- Create: `src/utils/calculateDeviceMetrics.ts`
- Create: `src/utils/calculateDeviceMetrics.spec.ts`

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { calculateDeviceMetrics } from './calculateDeviceMetrics';

describe('calculateDeviceMetrics', () => {
  it('computes metrics from valid inputs', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 10,
      unitCost: 20,
      targetRevenue: 500,
      deviceModel: 'X-100',
    });

    expect(result.totalCost).toBe(200);
    expect(result.profit).toBe(300);
    expect(result.conversionRate).toBe(0.02);
    expect(result.survivalRate).toBe(0.6);
    expect(result.deviceModel).toBe('X-100');
  });

  it('avoids division by zero when target revenue is zero', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 10,
      unitCost: 20,
      targetRevenue: 0,
      deviceModel: 'X-100',
    });

    expect(result.conversionRate).toBe(0);
    expect(result.survivalRate).toBe(0);
  });

  it('clamps negative values to zero before calculating', () => {
    const result = calculateDeviceMetrics({
      deviceSales: -10,
      unitCost: -20,
      targetRevenue: -500,
      deviceModel: 'X-100',
    });

    expect(result.totalCost).toBe(0);
    expect(result.profit).toBe(0);
    expect(result.conversionRate).toBe(0);
    expect(result.survivalRate).toBe(0);
  });

  it('treats empty values as zero', () => {
    const result = calculateDeviceMetrics({
      deviceSales: 0,
      unitCost: 0,
      targetRevenue: 0,
      deviceModel: '',
    });

    expect(result.totalCost).toBe(0);
    expect(result.profit).toBe(0);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- src/utils/calculateDeviceMetrics.spec.ts` or the repo's Vitest command.
Expected: module or function not found.

- [ ] **Step 3: Write the minimal pure function**

```ts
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
```

- [ ] **Step 4: Run the tests to verify they pass**

Run the same Vitest command from Step 2.
Expected: all metric tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/utils/calculateDeviceMetrics.ts src/utils/calculateDeviceMetrics.spec.ts
git commit -m "feat: add device metric calculations"
```

### Task 3: Add the Pinia setup store for calculator inputs

**Files:**
- Create: `src/stores/deviceCalculator.ts`
- Create: `src/stores/deviceCalculator.spec.ts`

- [ ] **Step 1: Write the failing store test**

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run the Vitest command for the store test.
Expected: store module or export not found.

- [ ] **Step 3: Write the minimal setup store**

```ts
import { ref } from 'vue';
import { defineStore } from 'pinia';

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
```

- [ ] **Step 4: Run the test to verify it passes**

Run the same Vitest command.
Expected: store state test passes.

- [ ] **Step 5: Commit**

```bash
git add src/stores/deviceCalculator.ts src/stores/deviceCalculator.spec.ts
git commit -m "feat: add calculator store"
```

### Task 4: Build the calculator view and wire it to the store and utility

**Files:**
- Modify: `src/views/DeviceCalculatorView.vue`
- Modify: `src/router/index.ts` if needed to keep the lazy route registration consistent
- Optional create: `src/components/DeviceMetricCard.vue` only if the view grows too large

- [ ] **Step 1: Write the failing component test or view assertion**

If the repo has Vue Test Utils set up, add a view test that confirms the page renders all four inputs and the result labels. Use the actual component text the final UI will show:

```ts
import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import DeviceCalculatorView from './DeviceCalculatorView.vue';

describe('DeviceCalculatorView', () => {
  it('renders calculator inputs and result labels', () => {
    const wrapper = mount(DeviceCalculatorView);

    expect(wrapper.text()).toContain('设备销量');
    expect(wrapper.text()).toContain('单台成本');
    expect(wrapper.text()).toContain('目标营收');
    expect(wrapper.text()).toContain('设备型号');
    expect(wrapper.text()).toContain('总成本');
    expect(wrapper.text()).toContain('利润');
    expect(wrapper.text()).toContain('转化率');
    expect(wrapper.text()).toContain('设备存活率');
  });
});
```

If component tests are not yet configured, verify by launching the app and checking the rendered page manually after implementation.

- [ ] **Step 2: Run the test or app check to verify it fails**

Run the Vue component test command or start the app.
Expected: the view does not yet render the full calculator UI.

- [ ] **Step 3: Implement the view with reactive bindings**

```vue
<template>
  <main class="mx-auto grid min-h-screen max-w-6xl gap-6 bg-slate-50 p-4 text-slate-900 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-8">
    <section class="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <label class="block space-y-2">
        <span class="text-sm font-medium">设备销量</span>
        <input v-model.number="store.deviceSales" type="number" min="0" class="w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <label class="block space-y-2">
        <span class="text-sm font-medium">单台成本</span>
        <input v-model.number="store.unitCost" type="number" min="0" class="w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <label class="block space-y-2">
        <span class="text-sm font-medium">目标营收</span>
        <input v-model.number="store.targetRevenue" type="number" min="0" class="w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <label class="block space-y-2">
        <span class="text-sm font-medium">设备型号</span>
        <input v-model="store.deviceModel" type="text" class="w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
    </section>

    <section class="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p class="text-sm text-slate-500">设备型号：{{ metrics.deviceModel || '未填写' }}</p>
      <p class="text-lg font-semibold">总成本：{{ formatNumber(metrics.totalCost) }}</p>
      <p class="text-lg font-semibold">利润：{{ formatNumber(metrics.profit) }}</p>
      <p class="text-lg font-semibold">转化率：{{ formatPercent(metrics.conversionRate) }}</p>
      <p class="text-lg font-semibold">设备存活率：{{ formatPercent(metrics.survivalRate) }}</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDeviceCalculatorStore } from '@/stores/deviceCalculator';
import { calculateDeviceMetrics } from '@/utils/calculateDeviceMetrics';

const store = useDeviceCalculatorStore();

const metrics = computed(() =>
  calculateDeviceMetrics({
    deviceSales: store.deviceSales,
    unitCost: store.unitCost,
    targetRevenue: store.targetRevenue,
    deviceModel: store.deviceModel,
  }),
);

function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}
</script>
```

Add only the minimal extra styling needed if the Tailwind utility classes need a small local override.

- [ ] **Step 4: Run the test or app check to verify it passes**

Run the component test or open the app in the browser.
Expected: inputs render, metrics update live, and the model appears in the results.

- [ ] **Step 5: Commit**

```bash
git add src/views/DeviceCalculatorView.vue src/router/index.ts
git commit -m "feat: build calculator view"
```

### Task 5: Final guard rails and verification

**Files:**
- Modify: `src/views/DeviceCalculatorView.vue`
- Modify: any global styles only if needed for spacing and responsiveness

- [ ] **Step 1: Verify the formatted output stays readable**

Check that `总成本` and `利润` render with the shared number formatter and that `转化率` and `设备存活率` render with a percent suffix on both desktop and mobile widths.

- [ ] **Step 2: Tighten invalid input behavior**

Keep the numeric fields bounded at zero in the UI and make sure empty values resolve to zero before calculation. If negative values are still possible through paste or manual entry, clamp them to zero before calling the calculator utility.

- [ ] **Step 3: Run the full verification suite**

Run the project’s TypeScript check, lint command, and Vitest suite.
Expected: no TypeScript errors, no lint errors, and all tests pass.

- [ ] **Step 4: Verify the page manually in the browser**

Open the app and confirm:
- entering numbers updates all metrics immediately
- the device model is visible in the results
- zero target revenue does not produce divide-by-zero noise
- the layout remains readable on a narrow viewport

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: complete device calculator"
```
