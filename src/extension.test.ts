import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { createExtension } from './extension';
import { NavItemBlueprint } from './blueprints/nav-item';
import { PageBlueprint } from './blueprints/page';
import { ClusterTabBlueprint } from './blueprints/cluster-tab';
import { CatalogCardBlueprint } from './blueprints/catalog-card';
import { InstanceActionBlueprint } from './blueprints/instance-action';
import { FormWidgetBlueprint } from './blueprints/form-widget';
import { UI_HOST_API_V1, UI_PLUGIN_SDK_RANGE } from './contracts';

const Dummy = () => createElement('div');

describe('createExtension', () => {
  it('derives the manifest slot list from contributions', () => {
    const ext = createExtension({
      manifest: { name: 'inari-ext-argocd', version: '0.1.0', kind: 'ui' },
      slots: [
        NavItemBlueprint({ name: 'argocd-nav', title: 'ArgoCD', path: '/argocd' }),
        PageBlueprint({ name: 'argocd-page', path: '/argocd', component: Dummy }),
        ClusterTabBlueprint({ name: 'argocd-tab', title: 'ArgoCD', component: Dummy }),
        CatalogCardBlueprint({ name: 'argocd-card', component: Dummy }),
        InstanceActionBlueprint({ name: 'argocd-sync', label: 'Sync', run: vi_fn() }),
        FormWidgetBlueprint({ name: 'secret-picker', component: Dummy }),
      ],
    });
    expect(ext.manifest.slots.map((s) => s.kind)).toEqual([
      'nav-item',
      'page',
      'cluster-tab',
      'catalog-card',
      'instance-action',
      'form-widget',
    ]);
    expect(ext.slots).toHaveLength(6);
    expect(ext.manifest.contracts.ui).toEqual({
      hostApi: UI_HOST_API_V1,
      sdk: UI_PLUGIN_SDK_RANGE,
    });
  });

  it('accepts explicit metadata matching the compiling SDK', () => {
    const ext = createExtension({
      manifest: {
        name: 'explicit',
        version: '0.1.0',
        kind: 'ui',
        contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE, futureUiField: true } },
      },
      slots: [NavItemBlueprint({ name: 'n', title: 't', path: '/p' })],
    });
    expect(ext.manifest.contracts.ui).toEqual({
      hostApi: UI_HOST_API_V1,
      sdk: UI_PLUGIN_SDK_RANGE,
      futureUiField: true,
    });
  });

  it('rejects contradictory explicit contract metadata', () => {
    expect(() =>
      createExtension({
        manifest: {
          name: 'x',
          version: '0.1.0',
          kind: 'ui',
          contracts: { ui: { hostApi: 'inari.ui.v2', sdk: UI_PLUGIN_SDK_RANGE } },
        },
        slots: [NavItemBlueprint({ name: 'n', title: 't', path: '/p' })],
      }),
    ).toThrow(/contract|hostApi/i);
  });

  it('rejects a contradictory explicit SDK range', () => {
    expect(() =>
      createExtension({
        manifest: {
          name: 'x',
          version: '0.1.0',
          kind: 'ui',
          contracts: { ui: { hostApi: UI_HOST_API_V1, sdk: '>=2.0.0' } },
        },
        slots: [NavItemBlueprint({ name: 'n', title: 't', path: '/p' })],
      }),
    ).toThrow(/contract|sdk/i);
  });

  it('rejects an invalid manifest', () => {
    expect(() =>
      createExtension({
        manifest: { name: 'Bad Name', version: '0.1.0', kind: 'ui' },
        slots: [NavItemBlueprint({ name: 'n', title: 't', path: '/p' })],
      }),
    ).toThrow();
  });

  it('rejects an extension with no slots', () => {
    expect(() =>
      createExtension({
        manifest: { name: 'x', version: '0.1.0', kind: 'ui' },
        slots: [],
      }),
    ).toThrow();
  });
});

function vi_fn() {
  return () => {};
}
