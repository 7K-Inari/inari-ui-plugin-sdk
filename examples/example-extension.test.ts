import { describe, expect, it } from 'vitest';
import extension from './example-extension';
import { UI_HOST_API_V1, UI_PLUGIN_SDK_RANGE } from '../src/contracts';

describe('example extension', () => {
  it('has a valid manifest and registered slots', () => {
    expect(extension.manifest.name).toBe('inari-ext-example');
    expect(extension.manifest.contracts.ui).toEqual({ hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE });
    expect(extension.manifest.slots.map((s) => s.kind).sort()).toEqual([
      'catalog-card',
      'cluster-tab',
      'instance-action',
      'nav-item',
      'page',
    ]);
  });
});
