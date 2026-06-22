import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '@/services/cloudStorageApi';
import DeviceCalculatorView from './DeviceCalculatorView.vue';

describe('DeviceCalculatorView', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.spyOn(api, 'getCurrentUser').mockResolvedValue(null);
    vi.spyOn(api, 'getRecords').mockResolvedValue([]);
  });

  it('renders the shared cloud storage table workbench', () => {
    const wrapper = mount(DeviceCalculatorView);

    expect(wrapper.text()).toContain('共享云存测算表');
    expect(wrapper.text()).toContain('公开只读');
    expect(wrapper.text()).toContain('新增测算');
    expect(wrapper.text()).toContain('云存营收');
  });
});
