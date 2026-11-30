<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<!-- Official AllOntologiesGraphView / OntologyGraphView canvas IA
     around the already-landed G6 primitive: dotted full-height host,
     overlay find-concept + 模型/数据, ControlButtons, keep-canvas
     data and search-empty shells. -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Input, Typography } from 'ant-design-vue';
import type { GraphSearchHighlight } from './ontologySearchHighlight';
import type { OntologyGraphData, OntologyGraphEdge } from './ontologyGraph';
import type { OntologyGraphSettings } from '@/types/ontologyDataGraph';
import type { OntologyTreeIndex } from './ontologyTree';
import OntologyGraphCanvas from './OntologyGraphCanvas.vue';
import OntologyTreeView from './OntologyTreeView.vue';
import OntologyControlButtons from './OntologyControlButtons.vue';

const props = defineProps<{
  testId: string;
  graph: OntologyGraphData;
  highlight?: GraphSearchHighlight | null;
  selectedNodeId?: string | null;
  selectedEdgeId?: string | null;
  surface: 'graph' | 'tree';
  graphMode: 'model' | 'data';
  search: string;
  settings?: OntologyGraphSettings;
  scopeKey?: string;
  treeIndex?: OntologyTreeIndex;
  isFetching?: boolean;
  showDataEmpty?: boolean;
  searchNoHit?: boolean;
  canEdit?: boolean;
  searchPlaceholderKey?: string;
}>();

const emit = defineEmits<{
  'update:search': [value: string];
  'update:graphMode': [mode: 'model' | 'data'];
  selectNode: [id: string | null];
  selectEdge: [edge: OntologyGraphEdge | null];
  nodeDblclick: [id: string];
  refresh: [];
}>();

const { t } = useI18n();
const canvasRef = ref<{
  fitView: () => Promise<void>;
  zoomIn: () => unknown;
  zoomOut: () => unknown;
  exportAsPng?: () => Promise<void>;
  exportAsSvg?: () => Promise<void>;
} | null>(null);

const showCanvas = computed(() => props.surface === 'graph' && props.graphMode === 'model');

defineExpose({
  fitView: () => canvasRef.value?.fitView(),
  zoomIn: () => canvasRef.value?.zoomIn(),
  zoomOut: () => canvasRef.value?.zoomOut(),
  exportAsPng: () => canvasRef.value?.exportAsPng?.(),
  exportAsSvg: () => canvasRef.value?.exportAsSvg?.(),
});
</script>

<template>
  <div class="ontology-studio-graph-stage" :data-testid="testId">
    <div class="ontology-studio-graph-stage__canvas">
      <div class="ontology-studio-graph-stage__dots" aria-hidden="true" />
      <div class="ontology-studio-graph-stage__search">
        <Input
          :value="search"
          allow-clear
          data-testid="ontology-graph-search"
          :aria-label="t('label.find-concept')"
          :placeholder="t(searchPlaceholderKey || 'label.find-concept')"
          @update:value="(value: string) => emit('update:search', value)"
        />
      </div>
      <div v-if="surface === 'graph'" class="ontology-studio-graph-stage__modes">
        <Button
          v-for="mode in (['model', 'data'] as const)"
          :key="mode"
          size="small"
          :type="graphMode === mode ? 'primary' : 'default'"
          :aria-pressed="graphMode === mode"
          :data-testid="`ontology-graph-mode-${mode}`"
          @click="emit('update:graphMode', mode)"
        >
          {{ t(`label.${mode}`) }}
        </Button>
      </div>
      <div class="ontology-studio-graph-stage__controls">
        <OntologyControlButtons
          :is-loading="isFetching"
          @fit-to-screen="() => void canvasRef?.fitView()"
          @zoom-in="() => canvasRef?.zoomIn()"
          @zoom-out="() => canvasRef?.zoomOut()"
          @refresh="emit('refresh')"
        />
      </div>
      <OntologyGraphCanvas
        v-if="showCanvas"
        ref="canvasRef"
        :graph="graph"
        :can-edit="canEdit ?? false"
        :highlight="highlight"
        :scope-key="scopeKey"
        :selected-node-id="selectedNodeId"
        :selected-edge-id="selectedEdgeId"
        :settings="settings"
        @select-node="(id: string | null) => emit('selectNode', id)"
        @node-dblclick="(id: string) => emit('nodeDblclick', id)"
        @select-edge="(edge: OntologyGraphEdge | null) => emit('selectEdge', edge)"
        @canvas-click="emit('selectNode', null)"
      />
      <OntologyTreeView
        v-if="surface === 'tree' && treeIndex"
        :index="treeIndex"
        :selected-node-id="selectedNodeId"
        :search-query="search"
        @select-node="(id: string) => emit('selectNode', id)"
      />
      <div
        v-if="surface === 'graph' && graphMode === 'data'"
        class="ontology-studio-graph-stage__data"
      >
        <slot name="data" />
        <div
          v-if="showDataEmpty"
          class="ontology-studio-graph-stage__data-empty"
          data-testid="ontology-data-empty-state"
        >
          <Typography.Title :level="4">
            {{ t('label.select-entity', { entity: t('label.concept') }) }}
          </Typography.Title>
          <Typography.Paragraph type="secondary">
            {{ t('message.ontology-data-graph-scope') }}
          </Typography.Paragraph>
          <slot name="data-empty" />
        </div>
      </div>
      <div
        v-if="searchNoHit && surface === 'graph' && graphMode === 'model'"
        class="ontology-studio-graph-stage__search-empty"
        data-testid="ontology-graph-search-empty"
      >
        <Typography.Title :level="5">{{ t('label.no-matching-result-plural') }}</Typography.Title>
      </div>
      <slot name="overlays" />
    </div>
    <div v-if="$slots.rail" class="ontology-studio-graph-stage__rail">
      <slot name="rail" />
    </div>
  </div>
</template>

<style scoped>
.ontology-studio-graph-stage {
  display: flex;
  height: 100%;
  min-height: 0;
  width: 100%;
}
.ontology-studio-graph-stage__canvas {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: var(--sm-bg-container);
}
.ontology-studio-graph-stage__dots {
  pointer-events: none;
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, var(--sm-border-secondary) 1px, transparent 1px);
  background-size: 22px 22px;
}
.ontology-studio-graph-stage__search {
  position: absolute;
  z-index: 6;
  top: 14px;
  left: 16px;
  width: 216px;
}
.ontology-studio-graph-stage__modes {
  position: absolute;
  z-index: 10;
  top: 14px;
  right: 16px;
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--sm-border-secondary);
  border-radius: 8px;
  background: var(--sm-bg-container);
}
.ontology-studio-graph-stage__controls {
  position: absolute;
  z-index: 6;
  bottom: 16px;
  left: 16px;
  border: 1px solid var(--sm-border-secondary);
  border-radius: 8px;
  background: var(--sm-bg-container);
  padding: 4px;
}
.ontology-studio-graph-stage__data,
.ontology-studio-graph-stage__search-empty,
.ontology-studio-graph-stage__data-empty {
  position: absolute;
  inset: 0;
  z-index: 5;
}
.ontology-studio-graph-stage__data-empty,
.ontology-studio-graph-stage__search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
  pointer-events: none;
}
.ontology-studio-graph-stage__data-empty > :deep(*),
.ontology-studio-graph-stage__search-empty > :deep(*) {
  pointer-events: auto;
}
.ontology-studio-graph-stage__rail {
  width: 320px;
  flex-shrink: 0;
  overflow: auto;
  border-left: 1px solid var(--sm-border-secondary);
  padding: 0 0 0 12px;
}
</style>
