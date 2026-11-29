/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client';

vi.mock('@/api/classifications', () => ({
  getClassification: vi.fn(),
  getClassificationByName: vi.fn(),
}));
vi.mock('@/api/glossaries', () => ({
  getGlossary: vi.fn(),
  getGlossaryByFqn: vi.fn(),
}));
vi.mock('@/api/glossaryTerms', () => ({
  getGlossaryTerm: vi.fn(),
  getGlossaryTermByFqn: vi.fn(),
}));
vi.mock('@/api/tags', () => ({
  getTag: vi.fn(),
  getTagByFqn: vi.fn(),
}));

import { getClassification, getClassificationByName } from '@/api/classifications';
import { getGlossary, getGlossaryByFqn } from '@/api/glossaries';
import { getGlossaryTerm, getGlossaryTermByFqn } from '@/api/glossaryTerms';
import { getTag, getTagByFqn } from '@/api/tags';
import { resolveOfficialFqn } from './officialFqn';

const notFound = () => Promise.reject(new ApiError(404, '', 'not found'));

describe('resolveOfficialFqn', () => {
  beforeEach(() => {
    vi.mocked(getClassification).mockReset();
    vi.mocked(getClassificationByName).mockReset();
    vi.mocked(getGlossary).mockReset();
    vi.mocked(getGlossaryByFqn).mockReset();
    vi.mocked(getGlossaryTerm).mockReset();
    vi.mocked(getGlossaryTermByFqn).mockReset();
    vi.mocked(getTag).mockReset();
    vi.mocked(getTagByFqn).mockReset();
  });

  it('resolves a glossary name through GET-by-name and does not guess a term', async () => {
    vi.mocked(getGlossaryByFqn).mockResolvedValue({
      id: 'g1',
      name: 'Business',
      fullyQualifiedName: 'Business',
    });
    await expect(resolveOfficialFqn('glossary-or-term', 'Business')).resolves.toEqual({
      kind: 'glossary',
      id: 'g1',
      fqn: 'Business',
    });
    expect(getGlossaryTermByFqn).not.toHaveBeenCalled();
  });

  it('resolves a dotted FQN as a glossary term first (official /glossary/:fqn)', async () => {
    vi.mocked(getGlossaryTermByFqn).mockResolvedValue({
      id: 't1',
      name: 'Customer',
      fullyQualifiedName: 'Business.Customer',
    });
    await expect(resolveOfficialFqn('glossary-or-term', 'Business.Customer')).resolves.toEqual({
      kind: 'term',
      id: 't1',
      fqn: 'Business.Customer',
    });
    expect(getGlossaryByFqn).not.toHaveBeenCalled();
  });

  it('falls back from a missing term FQN to a glossary name', async () => {
    vi.mocked(getGlossaryTermByFqn).mockImplementation(notFound);
    vi.mocked(getGlossaryTerm).mockImplementation(notFound);
    vi.mocked(getGlossaryByFqn).mockResolvedValue({
      id: 'g2',
      name: 'Business.Glossary',
      fullyQualifiedName: 'Business.Glossary',
    });
    await expect(resolveOfficialFqn('glossary-or-term', 'Business.Glossary')).resolves.toMatchObject({
      kind: 'glossary',
      id: 'g2',
    });
  });

  it('resolves a classification through official /classifications/name/{fqn}', async () => {
    vi.mocked(getClassificationByName).mockResolvedValue({
      id: 'c1',
      name: 'PII',
      fullyQualifiedName: 'PII',
    });
    await expect(resolveOfficialFqn('classification', 'PII')).resolves.toEqual({
      kind: 'classification',
      id: 'c1',
      fqn: 'PII',
    });
  });

  it('resolves a tag entity through official /tags/name/{fqn}', async () => {
    vi.mocked(getTagByFqn).mockResolvedValue({
      id: 'tag-1',
      name: 'Sensitive',
      fullyQualifiedName: 'PII.Sensitive',
    } as never);
    await expect(resolveOfficialFqn('tag', 'PII.Sensitive')).resolves.toEqual({
      kind: 'tag',
      id: 'tag-1',
      fqn: 'PII.Sensitive',
    });
  });

  it('decodes an encoded FQN before calling the name API', async () => {
    vi.mocked(getGlossaryByFqn).mockResolvedValue({
      id: 'g3',
      name: 'Data Quality',
      fullyQualifiedName: 'Data Quality',
    });
    await resolveOfficialFqn('glossary-or-term', 'Data%20Quality');
    expect(getGlossaryByFqn).toHaveBeenCalledWith('Data Quality');
  });
});
