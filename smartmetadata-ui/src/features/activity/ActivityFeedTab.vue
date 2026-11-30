<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { Button, Typography } from 'ant-design-vue';
import type { ActivityEvent, Conversation } from '@/types/collaboration';
import type { CollaborationTask } from '@/types/collaboration';
import AssetActivityPanel from '@/features/crud/AssetActivityPanel.vue';
import TaskDetailView from '@/views/collaboration/TaskDetailView.vue';
import TaskListV1 from './TaskListV1.vue';
import {
  ActivityFeedTabs,
  TaskStatusGroup,
  resolveActivityFeedSubTab,
} from './activityFeedTabs';
import { useActivityFeedTasks } from './useActivityFeedTasks';

const props = withDefaults(
  defineProps<{
    activity: ActivityEvent[];
    conversations: Conversation[];
    collaborationError: string;
    entityType: string;
    fqn: string;
    /**
     * Official ActivityFeedTab only mounts on the selected activity tab.
     * Product shells force-render every pane, so this flag is the official
     * "tab is selected" signal: the All surface may stay in the DOM, but
     * task-count / task-list fetches run only while the tab is active.
     */
    active?: boolean;
  }>(),
  { active: true },
);

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const activeTab = computed(() => resolveActivityFeedSubTab(route.params.subTab as string | string[] | undefined));
const isTaskActiveTab = computed(() => activeTab.value === ActivityFeedTabs.TASKS);
const isMentionsTab = computed(() => activeTab.value === ActivityFeedTabs.MENTIONS);
const isAllTab = computed(() => activeTab.value === ActivityFeedTabs.ALL);
const taskFilter = ref(TaskStatusGroup.Open);
const fqnRef = computed(() => props.fqn);
const surfaceActive = computed(() => props.active);
const tasksEnabled = computed(() => props.active && isTaskActiveTab.value);

const {
  tasks,
  selectedTask,
  loading,
  loadFailed,
  setActiveTask,
  refresh,
  openCount,
  closedCount,
} = useActivityFeedTasks({
  fqn: fqnRef,
  active: surfaceActive,
  enabled: tasksEnabled,
  taskFilter,
});

const allCount = computed(() => (props.activity?.length ?? 0) + (props.conversations?.length ?? 0));
const taskBadgeCount = computed(() =>
  taskFilter.value === TaskStatusGroup.Open ? openCount() : closedCount(),
);

const leftSelectedKey = computed(() =>
  activeTab.value === ActivityFeedTabs.ALL ? ActivityFeedTabs.ALL : ActivityFeedTabs.TASKS,
);

const emptyPlaceholder = computed(() => {
  if (loadFailed.value) {
    return {
      title: t('collaboration.tasks.loadFailed'),
      description: '',
    };
  }
  if (taskFilter.value === TaskStatusGroup.Closed) {
    return {
      title: t('message.no-closed-tasks-title'),
      description: t('message.no-closed-tasks-description'),
    };
  }
  return {
    title: t('message.no-open-tasks-title'),
    description: t('message.no-open-tasks-description'),
  };
});

function handleTabChange(subTab: string): void {
  setActiveTask();
  void router.replace({
    params: {
      ...route.params,
      tab: 'activity_feed',
      subTab,
    },
  });
}

function handleUpdateTaskFilter(filter: TaskStatusGroup): void {
  taskFilter.value = filter;
  setActiveTask();
}

function handleTaskClick(task: CollaborationTask): void {
  if (selectedTask.value?.id !== task.id) {
    setActiveTask(task);
  }
}

watch(isTaskActiveTab, (enabled) => {
  if (!enabled) {
    setActiveTask();
  }
});
</script>

<template>
  <div class="activity-feed-tab" data-testid="activity-feed-tab">
    <nav
      class="activity-feed-tab__left"
      :aria-label="t('label.activity-feed-plural')"
      data-testid="global-setting-left-panel"
    >
      <button
        type="button"
        class="activity-feed-tab__left-item"
        :class="{ 'activity-feed-tab__left-item--active': leftSelectedKey === ActivityFeedTabs.ALL }"
        :aria-current="leftSelectedKey === ActivityFeedTabs.ALL ? 'page' : undefined"
        data-testid="activity-feed-left-panel-all"
        @click="handleTabChange(ActivityFeedTabs.ALL)"
      >
        <span>{{ t('label.all') }}</span>
        <span data-testid="left-panel-all-count">{{ allCount }}</span>
      </button>
      <button
        type="button"
        class="activity-feed-tab__left-item"
        :class="{ 'activity-feed-tab__left-item--active': leftSelectedKey === ActivityFeedTabs.TASKS }"
        :aria-current="leftSelectedKey === ActivityFeedTabs.TASKS ? 'page' : undefined"
        data-testid="activity-feed-left-panel-tasks"
        @click="handleTabChange(ActivityFeedTabs.TASKS)"
      >
        <span>{{ t('label.task-plural') }}</span>
        <span data-testid="left-panel-task-count">{{ taskBadgeCount }}</span>
      </button>
    </nav>

    <div class="activity-feed-tab__main">
      <AssetActivityPanel
        v-if="isAllTab"
        :activity="activity"
        :conversations="conversations"
        :collaboration-error="collaborationError"
        :entity-type="entityType"
        :fqn="fqn"
      />

      <Typography.Paragraph v-else-if="isMentionsTab" data-testid="activity-feed-mentions-empty">
        {{ t('message.no-mentions') }}
      </Typography.Paragraph>

      <template v-else>
        <div class="activity-feed-tab__tasks">
          <div class="activity-feed-tab__filter" data-testid="task-filter-bar">
            <Button
              size="small"
              :type="taskFilter === TaskStatusGroup.Open ? 'primary' : 'default'"
              data-testid="open-tasks"
              @click="handleUpdateTaskFilter(TaskStatusGroup.Open)"
            >
              {{ t('label.open') }} ({{ openCount() }})
            </Button>
            <Button
              size="small"
              :type="taskFilter === TaskStatusGroup.Closed ? 'primary' : 'default'"
              data-testid="closed-tasks"
              @click="handleUpdateTaskFilter(TaskStatusGroup.Closed)"
            >
              {{ t('label.closed') }} ({{ closedCount() }})
            </Button>
          </div>
          <div class="activity-feed-tab__split">
            <div class="activity-feed-tab__list">
              <TaskListV1
                :task-list="tasks"
                :is-loading="loading"
                :selected-task="selectedTask"
                :empty-placeholder-text="emptyPlaceholder.title"
                :empty-placeholder-description="emptyPlaceholder.description"
                @task-click="handleTaskClick"
                @after-close="refresh"
              />
            </div>
            <div v-if="selectedTask" class="activity-feed-tab__detail" data-testid="activity-feed-task-panel">
              <TaskDetailView :id="selectedTask.id" embedded @after-close="refresh" />
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.activity-feed-tab {
  display: flex;
  align-items: stretch;
  min-height: 360px;
  gap: 16px;
}
.activity-feed-tab__left {
  width: 220px;
  flex-shrink: 0;
  border-right: 1px solid var(--sm-border-secondary);
  padding-top: 8px;
}
.activity-feed-tab__left-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 40px;
  padding: 0 16px;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  color: inherit;
}
.activity-feed-tab__left-item--active {
  font-weight: 600;
  box-shadow: inset 3px 0 0 var(--sm-border-secondary);
}
.activity-feed-tab__main {
  flex: 1;
  min-width: 0;
}
.activity-feed-tab__filter {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}
.activity-feed-tab__split {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}
.activity-feed-tab__list {
  width: 360px;
  flex-shrink: 0;
  min-width: 0;
}
.activity-feed-tab__detail {
  flex: 1;
  min-width: 0;
}
</style>
