/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */

/**
 * Official OntologyExplorerPage studio modes. Review has no tab;
 * a memory "view draft" link (`?draft=`) still opens it. Mode is
 * internal state, not a URL tab, except that leftover
 * `/govern/ontology/studio` replace-navigates onto official
 * `/governance/ontology` and can request edit via history state.
 */
export type StudioMode = 'view' | 'edit' | 'query' | 'ai' | 'review';

export interface StudioModeTab {
  id: StudioMode;
  labelKey: string;
}

export function computeModeTabs(
  canEditOntology: boolean,
  isOntologyAiEnabled: boolean,
): StudioModeTab[] {
  const editModeTabs: StudioModeTab[] = canEditOntology
    ? [{ id: 'edit', labelKey: 'label.edit' }]
    : [];
  const aiModeTabs: StudioModeTab[] = isOntologyAiEnabled
    ? [{ id: 'ai', labelKey: 'label.ai' }]
    : [];
  return [
    { id: 'view', labelKey: 'label.view' },
    ...editModeTabs,
    { id: 'query', labelKey: 'label.query' },
    ...aiModeTabs,
  ];
}

export function studioModeFor(draftId?: string): StudioMode {
  return draftId ? 'review' : 'view';
}

export function readPendingStudioMode(state: unknown): StudioMode | undefined {
  const mode = (state as { ontologyStudioMode?: unknown } | null)?.ontologyStudioMode;
  if (mode === 'view' || mode === 'edit' || mode === 'query' || mode === 'ai' || mode === 'review') {
    return mode;
  }
  return undefined;
}

export function linkedDraftId(query: Record<string, unknown> | { draft?: unknown }): string | undefined {
  const raw = (query as { draft?: unknown }).draft;
  return typeof raw === 'string' && raw.trim() ? raw : undefined;
}
