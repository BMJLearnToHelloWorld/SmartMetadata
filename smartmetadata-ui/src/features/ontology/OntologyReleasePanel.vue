<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Input, Select, Typography, message } from 'ant-design-vue';
import { listOntologyReleases } from '@/api/ontology';
import {
  activateOntologyRelease,
  captureOntologyRelease,
  getOntologyState,
} from '@/api/ontologyEdit';
import type { Ontology, OntologyRelease } from '@/types/ontology';
import type { OntologyState } from '@/types/ontologyEdit';
import { stageLabelKey, type PublicationTab } from './ontologyPublication';

const props = defineProps<{
  canEdit: boolean;
  ontology: Ontology;
  view: PublicationTab;
}>();

const emit = defineEmits<{
  openTask: [taskId: string];
  published: [];
}>();

const { t } = useI18n();
const state = ref<OntologyState | null>(null);
const releases = ref<OntologyRelease[]>([]);
const versionBump = ref('minor');
const releaseNotes = ref('');
const busy = ref('');
const errorMessage = ref('');

const latest = computed(() => props.ontology.publicationStatus?.latest);
const activeId = computed(() => state.value?.activeReleaseId || props.ontology.publicationStatus?.active?.releaseId);
const publishReleaseId = computed(() => {
  const latestId = latest.value?.releaseId;
  if (latestId && latestId !== activeId.value) {
    return latestId;
  }
  return releases.value.find((item) => item.id !== activeId.value)?.id;
});
const canPublish = computed(
  () => props.canEdit && Boolean(publishReleaseId.value) && state.value?.activationRevision !== undefined,
);
const stageText = computed(() => {
  const key = stageLabelKey(latest.value?.stage);
  return key ? t(key) : (latest.value?.stage ?? '');
});

async function load(): Promise<void> {
  errorMessage.value = '';
  try {
    const [nextState, page] = await Promise.all([
      getOntologyState(props.ontology.id),
      listOntologyReleases({ ontologyId: props.ontology.id, limit: 50 }),
    ]);
    state.value = nextState;
    releases.value = page.data;
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('server.unexpected-error');
  }
}

async function onCapture(): Promise<void> {
  if (!props.canEdit || state.value?.workingRevision === undefined) {
    return;
  }
  busy.value = 'capture';
  errorMessage.value = '';
  try {
    const fresh = await getOntologyState(props.ontology.id);
    state.value = fresh;
    if (fresh.workingRevision === undefined) {
      throw new Error(t('ontology.edit.noWorkingRevision'));
    }
    await captureOntologyRelease(props.ontology.id, {
      expectedWorkingRevision: fresh.workingRevision,
      versionBump: versionBump.value,
      releaseNotes: releaseNotes.value || undefined,
    });
    message.success(t('ontology.edit.releaseCaptured'));
    await load();
    emit('published');
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('server.unexpected-error');
  } finally {
    busy.value = '';
  }
}

async function onPublish(): Promise<void> {
  const releaseId = publishReleaseId.value;
  if (!canPublish.value || !releaseId || state.value?.activationRevision === undefined) {
    return;
  }
  busy.value = 'publish';
  errorMessage.value = '';
  try {
    const fresh = await getOntologyState(props.ontology.id);
    state.value = fresh;
    if (fresh.activationRevision === undefined) {
      throw new Error(t('ontology.edit.noActivationRevision'));
    }
    await activateOntologyRelease(props.ontology.id, {
      releaseId,
      expectedActivationRevision: fresh.activationRevision,
    });
    message.success(t('label.published'));
    await load();
    emit('published');
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('server.unexpected-error');
  } finally {
    busy.value = '';
  }
}

watch(
  () => props.ontology.id,
  () => {
    state.value = null;
    releases.value = [];
    releaseNotes.value = '';
    void load();
  },
);

onMounted(() => {
  void load();
});
</script>

<template>
  <div class="ontology-release-panel" data-testid="ontology-release-panel">
    <Typography.Text v-if="errorMessage" type="danger">{{ errorMessage }}</Typography.Text>
    <Typography.Text v-if="stageText" data-testid="ontology-release-stage">{{ stageText }}</Typography.Text>

    <template v-if="view === 'changes'">
      <Input
        v-model:value="releaseNotes"
        :aria-label="t('ontology.edit.releaseNotes')"
        data-testid="ontology-publication-notes"
      />
      <div class="ontology-release-panel__actions">
        <Select v-model:value="versionBump" style="width: 120px" data-testid="ontology-publication-bump">
          <Select.Option value="major">major</Select.Option>
          <Select.Option value="minor">minor</Select.Option>
          <Select.Option value="patch">patch</Select.Option>
        </Select>
        <Button
          :disabled="!canEdit || state?.workingRevision === undefined"
          :loading="busy === 'capture'"
          data-testid="ontology-publication-capture"
          @click="onCapture"
        >
          {{ t('ontology.edit.captureRelease') }}
        </Button>
        <Button
          type="primary"
          :disabled="!canPublish"
          :loading="busy === 'publish'"
          data-testid="ontology-publish-release"
          @click="onPublish"
        >
          {{ t('label.publish') }}
        </Button>
      </div>
    </template>

    <ul v-else class="ontology-release-panel__history">
      <li v-for="release in releases" :key="release.id">
        <button
          type="button"
          :data-testid="`ontology-release-select-${release.id}`"
        >
          {{ release.semanticVersion || release.displayName || release.name }}
          <span v-if="release.id === activeId">{{ t('label.active') }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ontology-release-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ontology-release-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ontology-release-panel__history {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ontology-release-panel__history button {
  display: flex;
  width: 100%;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  text-align: left;
  border: 1px solid var(--sm-border-secondary);
  border-radius: var(--sm-border-radius);
  background: var(--sm-bg-container);
  color: var(--sm-text-primary);
  cursor: pointer;
}
</style>
