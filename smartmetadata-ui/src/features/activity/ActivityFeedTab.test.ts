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
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { createTestI18n } from '@/test/i18n';
import type { CollaborationTask } from '@/types/collaboration';
import { ACTIVITY_FEED_TASK_LIST_FIELDS } from './activityFeedTabs';
import ActivityFeedTab from './ActivityFeedTab.vue';

const listTasks = vi.fn();
const getTaskCounts = vi.fn();
const resolveTask = vi.fn();

vi.mock('@/api/tasks', () => ({
  listTasks: (...args: unknown[]) => listTasks(...args),
  getTaskCounts: (...args: unknown[]) => getTaskCounts(...args),
  resolveTask: (...args: unknown[]) => resolveTask(...args),
}));

vi.mock('@/views/collaboration/TaskDetailView.vue', () => ({
  default: {
    name: 'TaskDetailView',
    props: {
      id: { type: String, required: true },
      embedded: { type: Boolean, default: false },
    },
    emits: ['afterClose'],
    template:
      '<div data-testid="entity-task-panel">Task panel {{ id }}<button data-testid="close-btn" @click="$emit(\'afterClose\')">Close</button></div>',
  },
}));

const openTask: CollaborationTask = {
  id: 't1',
  taskId: 'TASK-00007',
  name: 'Request description',
  displayName: 'Request description',
  status: 'Open',
  type: 'RequestDescription',
  assignees: [],
  comments: [],
  about: { id: 'e1', type: 'table', name: 'orders' },
};

let sessionUser: { id: string; name: string } | undefined;

async function mountTab(path = '/table/svc.db.orders/activity_feed/all', extraProps: Record<string, unknown> = {}) {
  const pinia = createPinia();
  setActivePinia(pinia);
  if (sessionUser) {
    useAuthStore().user = sessionUser;
  }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/:entityType/:fqn/:tab?/:subTab?',
        name: 'asset-subtab',
        component: { template: '<div />' },
      },
      { path: '/tasks/:id', name: 'task', component: { template: '<div />' } },
    ],
  });
  await router.push(path);
  await router.isReady();
  const wrapper = mount(ActivityFeedTab, {
    props: {
      activity: [{ id: 'a1', eventType: 'entityCreated', summary: 'created' }],
      conversations: [],
      collaborationError: '',
      entityType: 'table',
      fqn: 'svc.db.orders',
      ...extraProps,
    },
    global: { plugins: [pinia, router, Antd, createTestI18n()] },
  });
  await flushPromises();
  return { wrapper, router };
}

describe('ActivityFeedTab official tasks subtab', () => {
  beforeEach(() => {
    sessionUser = undefined;
    listTasks.mockReset();
    getTaskCounts.mockReset();
    resolveTask.mockReset();
    listTasks.mockResolvedValue({ data: [openTask], paging: { total: 1 } });
    getTaskCounts.mockResolvedValue({ open: 2, completed: 4, total: 6 });
  });

  it('shows the official All surface by default and does not list tasks until the tasks subtab', async () => {
    const { wrapper } = await mountTab();
    expect(wrapper.get('[data-testid="activity-feed-tab"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="asset-activity-table"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="left-panel-all-count"]').text()).toBe('1');
    expect(wrapper.get('[data-testid="left-panel-task-count"]').text()).toBe('2');
    expect(wrapper.find('[data-testid="task-feed-card"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="entity-task-panel"]').exists()).toBe(false);
    expect(listTasks).not.toHaveBeenCalled();
    expect(getTaskCounts).toHaveBeenCalledWith({
      aboutEntity: 'svc.db.orders',
      view: 'entity',
    });
    wrapper.unmount();
  });

  it('navigates to the official tasks subtab, lists via aboutEntity, and opens in-panel TaskTabNew', async () => {
    const { wrapper, router } = await mountTab();
    await wrapper.get('[data-testid="activity-feed-left-panel-tasks"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.params.subTab).toBe('tasks');
    expect(router.currentRoute.value.path).toBe('/table/svc.db.orders/activity_feed/tasks');
    expect(listTasks).toHaveBeenCalledWith({
      aboutEntity: 'svc.db.orders',
      fields: ACTIVITY_FEED_TASK_LIST_FIELDS,
      statusGroup: 'open',
      limit: 50,
    });
    expect(wrapper.get('[data-testid="task-feed-card"]').text()).toContain('#7');
    expect(wrapper.get('[data-testid="entity-task-panel"]').text()).toContain('t1');
    expect(wrapper.getComponent({ name: 'TaskDetailView' }).props()).toMatchObject({
      id: 't1',
      embedded: true,
    });
    expect(router.currentRoute.value.name).not.toBe('task');
    wrapper.unmount();
  });

  it('opens an existing tasks URL with the official list and in-panel detail', async () => {
    const { wrapper, router } = await mountTab('/table/svc.db.orders/activity_feed/tasks');
    expect(listTasks).toHaveBeenCalled();
    expect(wrapper.get('[data-testid="open-tasks"]').text()).toContain('2');
    expect(wrapper.get('[data-testid="closed-tasks"]').text()).toContain('4');
    expect(wrapper.get('[data-testid="entity-task-panel"]').exists()).toBe(true);
    expect(router.currentRoute.value.path).toBe('/table/svc.db.orders/activity_feed/tasks');
    wrapper.unmount();
  });

  it('refetches closed tasks with official statusGroup and shows official empty copy', async () => {
    listTasks
      .mockResolvedValueOnce({ data: [openTask], paging: { total: 1 } })
      .mockResolvedValueOnce({ data: [], paging: { total: 0 } });
    const { wrapper } = await mountTab('/table/svc.db.orders/activity_feed/tasks');
    await wrapper.get('[data-testid="closed-tasks"]').trigger('click');
    await flushPromises();
    expect(listTasks).toHaveBeenLastCalledWith({
      aboutEntity: 'svc.db.orders',
      fields: ACTIVITY_FEED_TASK_LIST_FIELDS,
      statusGroup: 'closed',
      limit: 50,
    });
    expect(wrapper.get('[data-testid="no-data-placeholder-container"]').text()).toContain('Nothing Closed Yet');
    expect(wrapper.get('[data-testid="no-data-placeholder"]').text()).toContain(
      'Completed tasks will appear here once resolved.',
    );
    expect(wrapper.find('[data-testid="entity-task-panel"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('does not present a failed tasks fetch as an official empty list', async () => {
    listTasks.mockRejectedValueOnce(new Error('boom'));
    const { wrapper } = await mountTab('/table/svc.db.orders/activity_feed/tasks');
    expect(wrapper.get('[data-testid="no-data-placeholder-container"]').text()).toContain('Failed to load tasks');
    expect(wrapper.get('[data-testid="no-data-placeholder-container"]').text()).not.toContain('Great News');
    wrapper.unmount();
  });

  it('shows the official mentions empty copy without inventing a mentions fetch', async () => {
    const { wrapper } = await mountTab('/table/svc.db.orders/activity_feed/mentions');
    expect(wrapper.get('[data-testid="activity-feed-mentions-empty"]').text()).toContain(
      'Looks like you and your team are all clear',
    );
    expect(listTasks).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('renders the All surface but does not fetch tasks while the force-rendered pane is inactive', async () => {
    const { wrapper } = await mountTab('/table/svc.db.orders/overview', { active: false });
    expect(wrapper.find('[data-testid="asset-activity-table"]').exists()).toBe(true);
    expect(listTasks).not.toHaveBeenCalled();
    expect(getTaskCounts).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('refreshes the official list after the in-panel task reports afterClose', async () => {
    const { wrapper } = await mountTab('/table/svc.db.orders/activity_feed/tasks');
    expect(listTasks).toHaveBeenCalledTimes(1);
    await wrapper.get('[data-testid="close-btn"]').trigger('click');
    await flushPromises();
    expect(listTasks).toHaveBeenCalledTimes(2);
    expect(getTaskCounts.mock.calls.length).toBeGreaterThan(1);
    wrapper.unmount();
  });

  it('refreshes the official list after a TaskFeedCard footer resolve', async () => {
    const assigned: CollaborationTask = {
      ...openTask,
      type: 'TagUpdate',
      assignees: [{ id: 'current-user-id', type: 'user', name: 'current-user' }],
      suggestionPayload: {
        fieldPath: 'tags',
        currentTags: [],
        suggestedTags: ['PersonalData.SpecialCategory'],
        tagsToAdd: ['PersonalData.SpecialCategory'],
        tagsToRemove: [],
        suggestedValue: '[{"tagFQN":"PersonalData.SpecialCategory"}]',
      },
    };
    listTasks.mockResolvedValue({ data: [assigned], paging: { total: 1 } });
    resolveTask.mockResolvedValue({ ...assigned, status: 'Approved' });
    sessionUser = { id: 'current-user-id', name: 'current-user' };
    const { wrapper } = await mountTab('/table/svc.db.orders/activity_feed/tasks');
    expect(listTasks).toHaveBeenCalledTimes(1);
    await wrapper.get('[data-testid="approve-button"]').trigger('click');
    await flushPromises();
    expect(resolveTask).toHaveBeenCalledWith(
      assigned.id,
      expect.objectContaining({ resolutionType: 'Approved' }),
    );
    expect(listTasks).toHaveBeenCalledTimes(2);
    expect(getTaskCounts.mock.calls.length).toBeGreaterThan(1);
    wrapper.unmount();
  });

});
