<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { Typography } from 'ant-design-vue';
import type { CollaborationTask } from '@/types/collaboration';
import { getTaskDisplayId } from '@/quality/testCaseLastRunBanner.utils';
import { getRelativeTime } from '@/utils/relativeTime';

const props = defineProps<{
  task: CollaborationTask;
  isActive?: boolean;
}>();

const emit = defineEmits<{
  taskClick: [task: CollaborationTask];
}>();

const { t } = useI18n();

const displayId = computed(() => getTaskDisplayId(props.task.taskId) || props.task.id);

const entityName = computed(
  () =>
    props.task.about?.displayName ||
    props.task.about?.name ||
    props.task.about?.fullyQualifiedName ||
    '',
);

const entityType = computed(() => props.task.about?.type || '');

const createdByName = computed(
  () => props.task.createdBy?.displayName || props.task.createdBy?.name || '',
);

const commentCount = computed(() => props.task.comments?.length ?? 0);

function onCardClick(): void {
  emit('taskClick', props.task);
}

function onCardKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onCardClick();
  }
}
</script>

<template>
  <div
    class="task-feed-card"
    :class="{ 'task-feed-card--active': isActive }"
    role="button"
    tabindex="0"
    data-testid="task-feed-card"
    :aria-label="`#${displayId} ${t('label.task')}`"
    @click="onCardClick"
    @keydown="onCardKeydown"
  >
    <div class="task-feed-card__row">
      <span
        class="task-feed-card__status"
        :data-testid="`task-status-icon-${(task.status || '').toLowerCase()}`"
      />
      <div class="task-feed-card__title">
        <RouterLink
          class="task-feed-card__id-link"
          data-testid="redirect-task-button-link"
          :to="{ name: 'task', params: { id: task.id } }"
          @click.stop
        >
          <Typography.Text class="task-details-id">#{{ displayId }}</Typography.Text>
        </RouterLink>
        <Typography.Text class="task-details-entity-link">
          {{ task.displayName || task.name || t('label.task') }}
        </Typography.Text>
        <Typography.Text v-if="entityName" data-testid="entity-link" class="header-link">
          {{ entityName }}
        </Typography.Text>
        <Typography.Text v-if="entityType" class="entity-type">({{ entityType }})</Typography.Text>
      </div>
    </div>
    <div class="task-feed-card__meta">
      <Typography.Text v-if="createdByName" data-testid="task-created-by">
        {{ createdByName }}
      </Typography.Text>
      <Typography.Text class="task-timestamp-text">
        {{ t('message.created-this-task-lowercase') }}
      </Typography.Text>
      <Typography.Text v-if="task.createdAt" data-testid="timestamp">
        {{ getRelativeTime(task.createdAt) }}
      </Typography.Text>
    </div>
    <div class="task-feed-card__footer">
      <Typography.Text v-if="commentCount > 0" data-testid="replies-count">
        {{ commentCount }}
      </Typography.Text>
      <Typography.Text v-if="task.assignees.length" data-testid="task-assignees">
        {{ task.assignees.map((item) => item.displayName || item.name || item.id).join(', ') }}
      </Typography.Text>
    </div>
  </div>
</template>

<style scoped>
.task-feed-card {
  cursor: pointer;
  border: 1px solid var(--sm-border-secondary);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
}
.task-feed-card--active {
  border-color: var(--sm-border-secondary);
  box-shadow: inset 3px 0 0 var(--sm-border-secondary);
}
.task-feed-card__row,
.task-feed-card__title,
.task-feed-card__meta,
.task-feed-card__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.task-feed-card__status {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--sm-border-secondary);
  flex-shrink: 0;
}
.task-feed-card__meta,
.task-feed-card__footer {
  margin-top: 6px;
}
</style>
