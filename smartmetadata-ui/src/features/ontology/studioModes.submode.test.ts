/**
 * Copyright 2026 SmartMetadata authors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */
import { describe, expect, it } from 'vitest';
import {
  getSubModeCaption,
  getSubModeConfiguration,
  resolveEditSurfaceChange,
  resolveViewSurfaceChange,
} from './studioModes';

const t = (key: string) => key;

describe('official Studio submode helpers', () => {
  it('uses the official explore and author captions', () => {
    expect(getSubModeCaption('view', t)).toBe('label.explore');
    expect(getSubModeCaption('edit', t)).toBe('label.author');
    expect(getSubModeCaption('query', t)).toBe('label.query');
  });

  it('exposes official view graph and tree surfaces', () => {
    const config = getSubModeConfiguration(
      'view',
      { editSurface: 'graph', viewSurface: 'graph', querySurface: 'console' },
      true,
      true,
      t,
    );
    expect(config).toEqual({
      id: 'graph',
      items: [
        { id: 'graph', label: 'label.graph' },
        { id: 'tree', label: 'label.tree' },
      ],
    });
    expect(resolveViewSurfaceChange('tree')).toBe('tree');
  });

  it('exposes official edit graph and term surfaces only for a native ontology', () => {
    const native = getSubModeConfiguration(
      'edit',
      { editSurface: 'definitions', viewSurface: 'graph', querySurface: 'console' },
      true,
      true,
      t,
    );
    expect(native).toEqual({
      id: 'definitions',
      items: [
        { id: 'graph', label: 'label.graph' },
        { id: 'definitions', label: 'label.term' },
      ],
    });
    const imported = getSubModeConfiguration(
      'edit',
      { editSurface: 'definitions', viewSurface: 'graph', querySurface: 'console' },
      true,
      false,
      t,
    );
    expect(imported).toEqual({
      id: 'graph',
      items: [{ id: 'graph', label: 'label.graph' }],
    });
    expect(resolveEditSurfaceChange('definitions')).toBe('definitions');
  });
});
