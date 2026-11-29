/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';
import {
  getTaskCounts,
  listTasks,
  type TaskCount,
} from '@/api/tasks';
import type { CollaborationTask } from '@/types/collaboration';
import {
  ACTIVITY_FEED_TASK_LIST_FIELDS,
  TaskStatusGroup,
  closedTaskCount,
  getEntityTaskCountParams,
  openTaskCount,
} from './activityFeedTabs';

/**
 * Official ActivityFeedProvider.getTaskData for an entity page:
 * `listTasks({ aboutEntity: fqn, fields, statusGroup, after })`
 * plus official `getTaskCounts({ aboutEntity, view: 'entity' })`.
 * User-profile scopes (assigned/mentions/visible) are not invented here.
 */
export function useActivityFeedTasks(options: {
  fqn: Ref<string>;
  /** When false, skip official count/list fetches (force-rendered hidden pane). */
  active: Ref<boolean>;
  enabled: Ref<boolean>;
  taskFilter: Ref<TaskStatusGroup>;
}) {
  const { t } = useI18n();
  const tasks = ref<CollaborationTask[]>([]);
  const selectedTask = ref<CollaborationTask | undefined>();
  const loading = ref(false);
  const counts = ref<TaskCount | undefined>();
  const loadFailed = ref(false);

  function setActiveTask(task?: CollaborationTask): void {
    selectedTask.value = task;
  }

  async function fetchCounts(fqn: string, active: { current: boolean }): Promise<void> {
    try {
      const next = await getTaskCounts(getEntityTaskCountParams(fqn));
      if (active.current) {
        counts.value = next;
      }
    } catch (error) {
      if (active.current) {
        counts.value = undefined;
        message.error(error instanceof Error ? error.message : t('collaboration.tasks.loadFailed'));
      }
    }
  }

  async function fetchTasks(
    fqn: string,
    taskFilter: TaskStatusGroup,
    active: { current: boolean },
  ): Promise<void> {
    loading.value = true;
    loadFailed.value = false;
    try {
      const page = await listTasks({
        aboutEntity: fqn,
        fields: ACTIVITY_FEED_TASK_LIST_FIELDS,
        statusGroup: taskFilter,
        limit: 50,
      });
      if (!active.current) {
        return;
      }
      tasks.value = page.data;
      if (!selectedTask.value || !page.data.some((task) => task.id === selectedTask.value?.id)) {
        selectedTask.value = undefined;
      }
    } catch (error) {
      if (!active.current) {
        return;
      }
      tasks.value = [];
      selectedTask.value = undefined;
      loadFailed.value = true;
      message.error(error instanceof Error ? error.message : t('collaboration.tasks.loadFailed'));
    } finally {
      if (active.current) {
        loading.value = false;
      }
    }
  }

  async function refresh(): Promise<void> {
    const fqn = options.fqn.value;
    if (!fqn || !options.active.value) {
      return;
    }
    const request = { current: true };
    await Promise.all([
      fetchCounts(fqn, request),
      options.enabled.value ? fetchTasks(fqn, options.taskFilter.value, request) : Promise.resolve(),
    ]);
  }

  watch(
    [() => options.fqn.value, () => options.active.value, () => options.enabled.value, () => options.taskFilter.value],
    ([fqn, surfaceActive, enabled], _prev, onCleanup) => {
      const request = { current: true };
      onCleanup(() => {
        request.current = false;
      });
      if (!fqn || !surfaceActive) {
        if (!surfaceActive) {
          loading.value = false;
          loadFailed.value = false;
        } else {
          tasks.value = [];
          selectedTask.value = undefined;
          counts.value = undefined;
          loading.value = false;
          loadFailed.value = false;
        }
        return;
      }
      void fetchCounts(fqn, request);
      if (enabled) {
        void fetchTasks(fqn, options.taskFilter.value, request);
      } else {
        loading.value = false;
        loadFailed.value = false;
      }
    },
    { immediate: true },
  );

  return {
    tasks,
    selectedTask,
    loading,
    loadFailed,
    counts,
    openCount: () => openTaskCount(counts.value),
    closedCount: () => closedTaskCount(counts.value),
    setActiveTask,
    refresh,
  };
}
