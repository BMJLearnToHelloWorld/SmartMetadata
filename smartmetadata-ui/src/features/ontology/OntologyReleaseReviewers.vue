<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<script setup lang="ts">
/**
 * Official OntologyReleaseReviewers: approval rule and reviewer list from the
 * official publication settings contract. The official User/Team search picker
 * remains residual unless an already-landed official picker is wired later;
 * this cut uses official fields and the official settings patch.
 */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Radio, Typography } from 'ant-design-vue';
import type { EntityRef } from '@/types/api';
import { OntologyApprovalRule } from '@/types/ontologyPublication';
import type { ReviewSettings, SettingsOutcome } from './useOntologyPublication.types';
import { getEntityName } from './ontologyPublication';

const props = defineProps<{
  settings: ReviewSettings;
  canEdit: boolean;
  assignees?: { assignee?: EntityRef; status?: string }[];
}>();
const emit = defineEmits<{ save: [settings: ReviewSettings] }>();
const { t } = useI18n();

const reviewers = computed(() => props.settings.reviewers ?? []);
const rule = computed(() => props.settings.approvalRule ?? OntologyApprovalRule.AnyReviewer);
const reviewerId = ref('');
const reviewerType = ref('user');

function save(next: ReviewSettings): void {
  emit('save', next);
}

function addReviewer(): void {
  const id = reviewerId.value.trim();
  if (!id || !props.canEdit) {
    return;
  }
  if (reviewers.value.some((item) => item.id === id)) {
    return;
  }
  save({
    approvalRule: rule.value,
    reviewers: [...reviewers.value, { id, type: reviewerType.value }],
  });
  reviewerId.value = '';
}

function removeReviewer(id: string): void {
  save({
    approvalRule: rule.value,
    reviewers: reviewers.value.filter((item) => item.id !== id),
  });
}
</script>

<template>
  <section data-testid="ontology-release-reviewers" class="reviewers">
    <Typography.Title :level="5">{{ t('label.reviewers') }}</Typography.Title>
    <Radio.Group
      :value="rule"
      :disabled="!canEdit"
      @change="(e: { target: { value: string } }) => save({ approvalRule: e.target.value as ReviewSettings['approvalRule'], reviewers: reviewers })"
    >
      <Radio value="AnyReviewer">{{ t('label.any-one') }}</Radio>
      <Radio value="AllReviewers">{{ t('label.all') }}</Radio>
    </Radio.Group>
    <p v-if="!reviewers.length">{{ t('message.ontology-no-reviewers') }}</p>
    <ul>
      <li v-for="reviewer in reviewers" :key="reviewer.id">
        {{ getEntityName(reviewer) }}
        <Button v-if="canEdit" size="small" @click="removeReviewer(reviewer.id)">{{ t('label.reviewers') }}</Button>
      </li>
    </ul>
    <div v-if="canEdit" class="add">
      <input v-model="reviewerId" :placeholder="t('label.add-reviewer')" />
      <Button size="small" data-testid="ontology-add-reviewer" @click="addReviewer">{{ t('label.add-reviewer') }}</Button>
    </div>
  </section>
</template>
