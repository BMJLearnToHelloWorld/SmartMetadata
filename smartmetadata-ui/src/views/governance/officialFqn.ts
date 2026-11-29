/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { ApiError } from '@/api/client';
import { getClassification, getClassificationByName } from '@/api/classifications';
import { getGlossary, getGlossaryByFqn } from '@/api/glossaries';
import { getGlossaryTerm, getGlossaryTermByFqn } from '@/api/glossaryTerms';
import { getTag, getTagByFqn } from '@/api/tags';
import { getDecodedFqn } from '@/utils/fqnPaths';

export type OfficialFqnKind = 'glossary-or-term' | 'classification' | 'tag';

export interface ResolvedOfficialFqn {
  kind: 'glossary' | 'term' | 'classification' | 'tag';
  id: string;
  fqn: string;
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

function decodeParam(raw: string): string {
  try {
    return getDecodedFqn(raw);
  } catch {
    return raw;
  }
}

async function firstFound<T>(attempts: Array<() => Promise<T>>): Promise<T> {
  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (error) {
      lastError = error;
      if (!isNotFound(error)) {
        throw error;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Entity was not found');
}

/**
 * Resolve an official path FQN (or a leftover id) to the product detail
 * view's id. Official glossary and term pages share `/glossary/:fqn`;
 * classification uses `/tags/:fqn`; tag entity pages use `/tag/:fqn`.
 */
export async function resolveOfficialFqn(
  kind: OfficialFqnKind,
  rawFqn: string,
): Promise<ResolvedOfficialFqn> {
  const fqn = decodeParam(rawFqn);
  if (!fqn) {
    throw new Error('Missing entity name');
  }

  if (kind === 'classification') {
    const entity = await firstFound([
      () => getClassificationByName(fqn),
      () => getClassification(fqn),
    ]);
    if (!entity.id) {
      throw new Error('Classification response was missing id');
    }
    return { kind: 'classification', id: entity.id, fqn: entity.fullyQualifiedName || fqn };
  }

  if (kind === 'tag') {
    const entity = await firstFound([() => getTagByFqn(fqn), () => getTag(fqn)]);
    if (!entity.id) {
      throw new Error('Tag response was missing id');
    }
    return { kind: 'tag', id: entity.id, fqn: entity.fullyQualifiedName || fqn };
  }

  const looksLikeTerm = fqn.includes('.');
  const termFirst = looksLikeTerm
    ? [() => getGlossaryTermByFqn(fqn), () => getGlossaryTerm(fqn)]
    : [() => getGlossaryTermByFqn(fqn)];
  const glossaryAttempts = [() => getGlossaryByFqn(fqn), () => getGlossary(fqn)];

  if (looksLikeTerm) {
    try {
      const term = await firstFound(termFirst);
      if (!term.id) {
        throw new Error('Glossary term response was missing id');
      }
      return { kind: 'term', id: term.id, fqn: term.fullyQualifiedName || fqn };
    } catch (error) {
      if (!isNotFound(error)) {
        throw error;
      }
    }
  }

  try {
    const glossary = await firstFound(glossaryAttempts);
    if (!glossary.id) {
      throw new Error('Glossary response was missing id');
    }
    return { kind: 'glossary', id: glossary.id, fqn: glossary.fullyQualifiedName || fqn };
  } catch (error) {
    if (!isNotFound(error) && looksLikeTerm) {
      throw error;
    }
  }

  const term = await firstFound(termFirst);
  if (!term.id) {
    throw new Error('Glossary term response was missing id');
  }
  return { kind: 'term', id: term.id, fqn: term.fullyQualifiedName || fqn };
}
declare module 'vue-router' {
  interface RouteMeta {
    officialFqnKind?: OfficialFqnKind;
  }
}
