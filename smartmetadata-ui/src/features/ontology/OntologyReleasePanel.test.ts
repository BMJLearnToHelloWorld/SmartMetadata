/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { flushPromises, mount } from '@vue/test-utils';
import Antd from 'ant-design-vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestI18n } from '@/test/i18n';
import type { Ontology, OntologyRelease } from '@/types/ontology';
import OntologyReleasePanel from './OntologyReleasePanel.vue';

const { activateOntologyRelease, captureOntologyRelease, getOntologyState, listOntologyReleases } = vi.hoisted(() => ({
  activateOntologyRelease: vi.fn(),
  captureOntologyRelease: vi.fn(),
  getOntologyState: vi.fn(),
  listOntologyReleases: vi.fn(),
}));

vi.mock('@/api/ontologyEdit', () => ({
  activateOntologyRelease,
  captureOntologyRelease,
  getOntologyState,
}));

vi.mock('@/api/ontology', () => ({
  listOntologyReleases,
}));

const previous: OntologyRelease = {
  id: 'release-1',
  name: 'release-1',
  semanticVersion: '1.0.0',
};
const latest: OntologyRelease = {
  id: 'release-5',
  name: 'release-5',
  semanticVersion: '1.5.0',
};
const ontology: Ontology = {
  id: 'ontology-1',
  name: 'Sales',
  fullyQualifiedName: 'Sales',
  owners: [],
  reviewers: [],
  publicationStatus: {
    unpublishedChanges: 1,
    latest: { releaseId: 'release-5', releaseRevision: 5, semanticVersion: '1.5.0', stage: 'Approved' },
    active: { releaseId: 'release-1', releaseRevision: 1, semanticVersion: '1.0.0' },
  },
};

async function render(view: 'changes' | 'releases' = 'changes') {
  const wrapper = mount(OntologyReleasePanel, {
    props: { canEdit: true, ontology, view },
    global: { plugins: [Antd, createTestI18n()] },
  });
  await flushPromises();
  return wrapper;
}

describe('OntologyReleasePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getOntologyState.mockResolvedValue({
      ontologyId: 'ontology-1',
      workingRevision: 7,
      activationRevision: 3,
      lastReleaseRevision: 5,
      activeReleaseId: 'release-1',
    });
    listOntologyReleases.mockResolvedValue({ data: [latest, previous], paging: { total: 2 } });
    activateOntologyRelease.mockResolvedValue({
      ontologyId: 'ontology-1',
      activationRevision: 4,
      activeReleaseId: 'release-5',
    });
  });

  it('publishes the captured version with the official activation contract', async () => {
    const wrapper = await render('changes');
    expect(wrapper.get('[data-testid="ontology-publish-release"]').attributes('disabled')).toBeUndefined();
    await wrapper.get('[data-testid="ontology-publish-release"]').trigger('click');
    await flushPromises();
    expect(activateOntologyRelease).toHaveBeenCalledWith('ontology-1', {
      releaseId: 'release-5',
      expectedActivationRevision: 3,
    });
    expect(wrapper.emitted('published')).toHaveLength(1);
  });

  it('marks the active release in history', async () => {
    const wrapper = await render('releases');
    expect(wrapper.get('[data-testid="ontology-release-select-release-5"]').text()).toContain('1.5.0');
    expect(wrapper.get('[data-testid="ontology-release-select-release-1"]').text()).toMatch(/Active|当前|活跃/);
    expect(wrapper.get('[data-testid="ontology-release-select-release-5"]').text()).not.toMatch(/Active|当前|活跃/);
  });
});
