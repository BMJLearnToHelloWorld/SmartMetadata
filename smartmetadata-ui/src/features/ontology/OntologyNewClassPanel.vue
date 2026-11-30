<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<!-- Official OntologyNewClassPanel chrome on the edit graph
     (OntologyExplorerPage / OntologyGraphView when isEditing).
     The official change-set apply path is used when the parent
     handles `submit`; this panel collects the official class identity. -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Input, Typography } from 'ant-design-vue';
import { CloseOutlined } from '@ant-design/icons-vue';

const emit = defineEmits<{
  close: [];
  submit: [draft: { name: string; localName: string; description: string }];
}>();
const { t } = useI18n();
const name = ref('');
const localName = ref('');
const description = ref('');
const canSubmit = computed(() => Boolean(name.value.trim()));

function onSubmit(): void {
  if (!canSubmit.value) {
    return;
  }
  emit('submit', {
    name: name.value.trim(),
    localName: localName.value.trim() || name.value.trim(),
    description: description.value,
  });
}
</script>

<template>
  <div class="ontology-new-class-panel" data-testid="ontology-new-class-panel">
    <div class="ontology-new-class-panel__header">
      <Typography.Text strong>{{ t('label.add-entity', { entity: t('label.concept') }) }}</Typography.Text>
      <Button type="text" size="small" data-testid="ontology-new-class-close" @click="emit('close')">
        <CloseOutlined />
      </Button>
    </div>
    <label>{{ t('label.name') }}</label>
    <Input v-model:value="name" data-testid="ontology-new-class-name" />
    <label>{{ t('label.local-name') }}</label>
    <Input v-model:value="localName" data-testid="ontology-new-class-local-name" />
    <label>{{ t('label.description') }}</label>
    <Input.TextArea v-model:value="description" :rows="3" data-testid="ontology-new-class-description" />
    <Button type="primary" data-testid="ontology-new-class-submit" :disabled="!canSubmit" @click="onSubmit">
      {{ t('label.create') }}
    </Button>
  </div>
</template>

<style scoped>
.ontology-new-class-panel {
  position: absolute;
  z-index: 8;
  top: 56px;
  left: 16px;
  width: 280px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--sm-border-secondary);
  border-radius: 8px;
  background: var(--sm-bg-container);
}
.ontology-new-class-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
