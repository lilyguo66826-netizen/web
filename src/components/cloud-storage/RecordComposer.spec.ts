import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import RecordComposer from './RecordComposer.vue';

describe('RecordComposer', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders the add-record form fields', () => {
    const wrapper = mount(RecordComposer);

    expect(wrapper.text()).toContain('新增测算');
    expect(wrapper.text()).toContain('设备目标销量');
    expect(wrapper.text()).toContain('付费设备数量');
    expect(wrapper.text()).toContain('云存单价');
  });
});
