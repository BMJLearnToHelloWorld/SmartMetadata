<!--
  Copyright 2026 SmartMetadata authors.
  Licensed under the Apache License, Version 2.0.
-->
<!-- Vue port of official components/common/Loader/Loader.tsx. -->
<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: "default" | "small" | "x-small";
    type?: "default" | "success" | "error" | "white";
    fullScreen?: boolean;
    dataTestId?: string;
  }>(),
  { size: "default", type: "default", fullScreen: false, dataTestId: "loader" },
);
</script>

<template>
  <div v-if="fullScreen" class="sm-loader-full" data-testid="full-screen-loader">
    <div
      class="sm-loader"
      :class="[`sm-loader--${size}`, `sm-loader--${type}`]"
      :data-testid="dataTestId"
    />
  </div>
  <div
    v-else
    class="sm-loader"
    :class="[`sm-loader--${size}`, `sm-loader--${type}`]"
    :data-testid="dataTestId"
  />
</template>

<style scoped>
.sm-loader-full {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  flex: 1 1 auto;
}
.sm-loader {
  width: 36px;
  height: 36px;
  margin: 24px auto;
  border-radius: 50%;
  border: 3px solid var(--sm-border-secondary);
  border-top-color: var(--sm-color-primary);
  animation: sm-loader-spin 0.8s linear infinite;
}
.sm-loader--small {
  width: 24px;
  height: 24px;
  border-width: 2px;
  margin: 16px auto;
}
.sm-loader--x-small {
  width: 16px;
  height: 16px;
  border-width: 2px;
  margin: 8px auto;
}
.sm-loader--success {
  border-top-color: var(--sm-color-success, #389e0d);
}
.sm-loader--error {
  border-top-color: var(--sm-color-error, #cf1322);
}
.sm-loader--white {
  border-color: rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
}
@keyframes sm-loader-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
