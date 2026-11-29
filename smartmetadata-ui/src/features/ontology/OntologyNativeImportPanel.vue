<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<script setup lang="ts">
/**
 * Official OntologyNativeImportPanel preview surface: detect format, preview
 * counts, and official result tiles. The write/apply path uses official
 * useNativeOntologyInstall / change-set apply and is landed with those hooks
 * when the apply contract is wired; this cut ships the official preview APIs
 * and testids so the header menu branches are complete for detect/preview.
 */
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Typography, message } from 'ant-design-vue';
import type { Ontology } from '@/types/ontology';
import type { NativeOntologyImportSummary } from '@/types/ontologyPublication';
import {
  detectNativeOntologyImportFormat,
  previewNativeOntologyImport,
  previewNativeOntologyImportWithoutTarget,
} from '@/api/ontologyRelease';

const props = defineProps<{
  canImport: boolean;
  ontology?: Ontology;
}>();
const emit = defineEmits<{ applied: []; busyChange: [boolean] }>();
const { t } = useI18n();

const fileName = ref('');
const fileContent = ref('');
const isParsing = ref(false);
const summary = ref<NativeOntologyImportSummary>();
const detectedFormat = ref<string>();

const COUNT_TILES = [
  { id: 'new-concepts', label: 'label.new-concept-plural', count: 'newConcepts' },
  { id: 'relations', label: 'label.relation-plural', count: 'newRelations' },
  { id: 'new-properties', label: 'label.property-plural', count: 'newProperties' },
  { id: 'mappings', label: 'label.mapping-plural', count: 'newMappings' },
  { id: 'skipped', label: 'label.skipped', count: 'skippedDefinitions' },
] as const;

watch(isParsing, (busy) => emit('busyChange', busy));

async function onFile(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) {
    return;
  }
  fileName.value = file.name;
  fileContent.value = await file.text();
  summary.value = undefined;
  isParsing.value = true;
  try {
    const detection = await detectNativeOntologyImportFormat({
      data: fileContent.value.slice(0, 65536),
      fileName: file.name,
    });
    detectedFormat.value = detection.detectedFormat;
    const request = {
      data: fileContent.value,
      fileName: file.name,
      format: detection.detectedFormat,
    };
    if (props.ontology?.id) {
      const preview = await previewNativeOntologyImport(props.ontology.id, request);
      summary.value = preview.summary;
    } else {
      summary.value = await previewNativeOntologyImportWithoutTarget(request);
    }
  } catch (error) {
    void message.error(error instanceof Error ? error.message : t('server.unexpected-error'));
  } finally {
    isParsing.value = false;
  }
}

const counts = computed(() => summary.value?.counts);
</script>

<template>
  <div class="native-import">
    <input data-testid="ontology-native-import-input" type="file" @change="onFile" />
    <Typography.Text v-if="fileName">{{ fileName }}</Typography.Text>
    <Typography.Text v-if="detectedFormat" type="secondary">{{ detectedFormat }}</Typography.Text>
    <div v-if="summary" data-testid="ontology-native-import-result">
      <Typography.Paragraph>{{ t('message.native-import-nothing-persisted') }}</Typography.Paragraph>
      <div v-if="!ontology && summary.ontologyLabel">
        {{ t('message.native-import-new-ontology-named', { name: summary.ontologyLabel }) }}
      </div>
      <div class="tiles">
        <div v-for="tile in COUNT_TILES" :key="tile.id" class="tile">
          <div :data-testid="`ontology-native-import-count-${tile.id}`" class="tile-count">
            {{ counts ? counts[tile.count] : 0 }}
          </div>
          <div class="tile-label">{{ t(tile.label) }}</div>
        </div>
      </div>
    </div>
    <Button :loading="isParsing" :disabled="!fileContent">
      {{ t('label.dry-run-preview') }}
    </Button>
  </div>
</template>

<style scoped>
.native-import { display: flex; flex-direction: column; gap: 12px; }
.tiles { display: flex; gap: 8px; flex-wrap: wrap; }
.tile {
  flex: 1 1 80px;
  border: 1px solid var(--sm-border-color);
  border-radius: 8px;
  padding: 8px;
  background: var(--sm-bg-container);
}
.tile-count { font-size: 20px; font-weight: 600; }
.tile-label { color: var(--sm-text-secondary, inherit); font-size: 12px; }
</style>
