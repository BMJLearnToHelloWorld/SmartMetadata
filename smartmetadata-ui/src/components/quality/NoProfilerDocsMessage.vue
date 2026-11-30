<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.

  Official Transi18next for message.no-profiler-card-message-with-link
  (TableProfilerChart / SingleColumnProfile). Vue i18n-t renders the
  official <0>here</0> slot as the docs link; t() would show the tags.
-->
<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const PROFILER_WORKFLOW_DOCS =
  'https://docs.open-metadata.org/latest/how-to-guides/data-quality-observability/profiler/workflow';

const { t } = useI18n();
</script>

<template>
  <i18n-t keypath="message.no-profiler-card-message-with-link" tag="span" data-testid="no-profiler-card-message">
    <template #0>
      <a :href="PROFILER_WORKFLOW_DOCS" target="_blank" rel="noreferrer" :aria-label="t('label.documentation')">
        <slot />
      </a>
    </template>
  </i18n-t>
</template>
