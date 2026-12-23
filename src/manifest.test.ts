import { describe, expect, it } from 'vitest';
import { parseExtensionManifest } from './manifest';

function validManifest() {
  return {
    name: 'inari-ext-argocd',
    version: '0.1.0',
    kind: 'ui',
    contracts: { ui: { hostApi: 'inari.ui.v1', sdk: '>=0.1.8 <2.0.0' } },
    slots: [{ kind: 'nav-item', name: 'argocd-nav' }],
  };
}

describe('parseExtensionManifest', () => {
  it('parses a valid declared manifest', () => {
    const m = parseExtensionManifest(validManifest());
    expect(m.name).toBe('inari-ext-argocd');
    expect(m.contracts.ui.hostApi).toBe('inari.ui.v1');
    expect(m.slots).toHaveLength(1);
  });

  it('accepts explicit future declarations and preserves additive contract fields', () => {
    const future = parseExtensionManifest({
      ...validManifest(),
      contracts: {
        ui: { hostApi: 'inari.ui.v2', sdk: '^1.0.0', futureUiField: true },
        futureContractsField: 'kept',
      },
    });
    expect(future.contracts.ui.hostApi).toBe('inari.ui.v2');
    expect(future.contracts.ui.futureUiField).toBe(true);
    expect(future.contracts.futureContractsField).toBe('kept');
  });

  it('requires contracts and contracts.ui in raw manifests', () => {
    for (const input of [
      { ...validManifest(), contracts: undefined },
      { ...validManifest(), contracts: {} },
      { ...validManifest(), contracts: { ui: undefined } },
    ]) {
      expect(() => parseExtensionManifest(input)).toThrow();
    }
  });

  it('rejects malformed declaration shapes and field types', () => {
    for (const contracts of [
      null,
      'inari.ui.v1',
      { ui: null },
      { ui: 'inari.ui.v1' },
      { ui: { hostApi: 42, sdk: '^0.1.8' } },
      { ui: { hostApi: 'inari.ui.v1', sdk: 42 } },
      { ui: { hostApi: '', sdk: '^0.1.8' } },
      { ui: { hostApi: ' ', sdk: '^0.1.8' } },
      { ui: { hostApi: 'inari.ui.v1', sdk: '' } },
      { ui: { hostApi: 'inari.ui.v1', sdk: ' ' } },
    ]) {
      expect(() => parseExtensionManifest({ ...validManifest(), contracts })).toThrow();
    }
  });

  it('rejects wrong kind', () => {
    expect(() => parseExtensionManifest({ ...validManifest(), kind: 'backend' })).toThrow();
  });

  it('rejects bad slot kind', () => {
    expect(() =>
      parseExtensionManifest({ ...validManifest(), slots: [{ kind: 'free-form', name: 'p' }] }),
    ).toThrow();
  });

  it('rejects empty slots', () => {
    expect(() => parseExtensionManifest({ ...validManifest(), slots: [] })).toThrow();
  });

  it('rejects non kebab-case name', () => {
    expect(() => parseExtensionManifest({ ...validManifest(), name: 'Bad_Name' })).toThrow();
  });
});
