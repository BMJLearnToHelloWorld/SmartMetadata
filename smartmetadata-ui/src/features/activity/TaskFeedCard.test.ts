/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { flushPromises, mount } from '@vue/test-utils';
import Antd from 'ant-design-vue';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createTestI18n } from '@/test/i18n';
import type { CollaborationTask } from '@/types/collaboration';
import TaskFeedCard from './TaskFeedCard.vue';

const task: CollaborationTask = {
  id: 't1',
  taskId: 'TASK-00012',
  name: 'Request description',
  displayName: 'Request description',
  status: 'Open',
  type: 'RequestDescription',
  createdAt: 1_700_000_000_000,
  createdBy: { id: 'u1', name: 'amy', displayName: 'Amy' },
  about: { id: 'e1', type: 'table', name: 'orders', displayName: 'orders' },
  assignees: [{ id: 'u2', name: 'bob', displayName: 'Bob' }],
  comments: [{ message: 'please take a look' }],
};

async function mountCard(isActive = false) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/tasks/:id', name: 'task', component: { template: '<div />' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div />' } },
    ],
  });
  await router.push('/');
  await router.isReady();
  const wrapper = mount(TaskFeedCard, {
    props: { task, isActive },
    global: { plugins: [router, Antd, createTestI18n()] },
  });
  return { wrapper, router };
}

describe('TaskFeedCard', () => {
  it('renders the official display id and emits taskClick on the card, not on the id link', async () => {
    const { wrapper, router } = await mountCard(true);
    expect(wrapper.get('[data-testid="task-feed-card"]').text()).toContain('#12');
    expect(wrapper.get('[data-testid="task-feed-card"]').classes()).toContain('task-feed-card--active');
    expect(wrapper.get('[data-testid="task-created-by"]').text()).toContain('Amy');
    expect(wrapper.get('[data-testid="entity-link"]').text()).toContain('orders');
    expect(wrapper.get('[data-testid="replies-count"]').text()).toContain('1');

    await wrapper.get('[data-testid="task-feed-card"]').trigger('click');
    expect(wrapper.emitted('taskClick')?.[0]?.[0]).toEqual(task);
    expect(router.currentRoute.value.name).not.toBe('task');

    await wrapper.get('[data-testid="redirect-task-button-link"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('task');
    expect(router.currentRoute.value.params.id).toBe('t1');
    wrapper.unmount();
  });
});
