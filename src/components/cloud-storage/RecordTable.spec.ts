import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import RecordTable from './RecordTable.vue';

describe('RecordTable', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders table headings for input and computed columns', () => {
    const wrapper = mount(RecordTable);

    expect(wrapper.text()).toContain('云存营收');
    expect(wrapper.text()).toContain('利润率');
    expect(wrapper.text()).toContain('云存激活率');
    expect(wrapper.text()).toContain('历史');
  });
});
