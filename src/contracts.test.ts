import { describe, expect, it } from 'vitest';
import { satisfies } from 'semver';
import {
  evaluateUICompatibility,
  evaluateUIRegistryCompatibility,
  UI_HOST_API_V1,
  UI_PLUGIN_SDK_RANGE,
  type UICompatibilityResult,
} from './contracts';
import packageJson from '../package.json' with { type: 'json' };

const v1 = { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE };

describe('UI contract metadata', () => {
  it('keeps the package version inside its declared compatibility range', () => {
    expect(satisfies(packageJson.version, UI_PLUGIN_SDK_RANGE)).toBe(true);
  });

  it('accepts a compatible registry and remote declaration', () => {
    const result = evaluateUICompatibility({ registry: v1, remote: v1 });
    expect(result.status).toBe('compatible');
    expect(result.reason).toBeUndefined();
    expect(result.actual).toEqual({ registry: v1, remote: v1 });
  });

  it('requires both registry and remote declarations without a legacy result', () => {
    for (const input of [
      {},
      { registry: v1 },
      { remote: v1 },
      { registry: null, remote: v1 },
      { registry: v1, remote: null },
    ]) {
      const result = evaluateUICompatibility(input);
      expect(result.status).toBe('incompatible');
      expect(result.reason).toBe('contract_required');
    }
  });

  it('gives requested presence precedence over a malformed other half', () => {
    expect(evaluateUICompatibility({ registry: null, remote: 'bad' }).reason).toBe('contract_required');
    expect(evaluateUICompatibility({ registry: 'bad', remote: null }).reason).toBe('contract_required');
  });

  it('rejects malformed runtime declarations without throwing', () => {
    for (const input of [
      { registry: 'inari.ui.v1', remote: v1 },
      { registry: [], remote: v1 },
      { registry: { hostApi: 42, sdk: UI_PLUGIN_SDK_RANGE }, remote: v1 },
      { registry: v1, remote: { hostApi: UI_HOST_API_V1, sdk: 42 } },
      { registry: { hostApi: ' ', sdk: UI_PLUGIN_SDK_RANGE }, remote: v1 },
      { registry: { ...v1, sdk: '' }, remote: v1 },
      { registry: v1, remote: { ...v1, sdk: ' ' } },
      { registry: v1, remote: { ...v1, sdk: 'not-a-range' } },
    ]) {
      const result: UICompatibilityResult = evaluateUICompatibility(input);
      expect(result.status).toBe('incompatible');
      expect(result.reason).toBe('contract_malformed');
    }
  });

  it('rejects malformed host support configuration', () => {
    expect(evaluateUICompatibility({ registry: v1, remote: v1, supportedSdkRange: 'bad' }).reason).toBe('contract_malformed');
    expect(evaluateUICompatibility({ registry: v1, remote: v1, supportedSdkRange: ' ' }).reason).toBe('contract_malformed');
    expect(evaluateUICompatibility({ registry: v1, remote: v1, supportedHostApis: [] }).reason).toBe('contract_malformed');
  });

  it('rejects unsupported host APIs and SDK ranges', () => {
    const future = { hostApi: 'inari.ui.v2', sdk: UI_PLUGIN_SDK_RANGE };
    const hostResult = evaluateUICompatibility({ registry: future, remote: future });
    expect(hostResult.status).toBe('incompatible');
    expect(hostResult.reason).toBe('contract_unsupported');
    expect(hostResult.required.hostApis).toContain(UI_HOST_API_V1);

    const futureSdk = { ...v1, sdk: '>=2.0.0' };
    expect(evaluateUICompatibility({ registry: futureSdk, remote: futureSdk }).reason).toBe('contract_unsupported');
  });

  it('rejects registry/remote declaration mismatch', () => {
    expect(evaluateUICompatibility({ registry: v1, remote: { ...v1, hostApi: 'inari.ui.v2' } }).reason).toBe('declaration_mismatch');
    expect(evaluateUICompatibility({ registry: v1, remote: { ...v1, sdk: '>=2.0.0' } }).reason).toBe('declaration_mismatch');
  });

  it('supports v1 additive ranges and future v1+v2 overlap', () => {
    expect(evaluateUICompatibility({ registry: v1, remote: { ...v1, sdk: '^0.1.8' } }).status).toBe('compatible');
    const future = { ...v1, hostApi: 'inari.ui.v2' };
    expect(evaluateUICompatibility({ registry: future, remote: future, supportedHostApis: ['inari.ui.v1', 'inari.ui.v2'] }).status).toBe('compatible');
  });
});

describe('UI registry preflight', () => {
  it('validates only the registry declaration without inventing remote metadata', () => {
    const result = evaluateUIRegistryCompatibility({ registry: v1 });
    expect(result.status).toBe('compatible');
    expect(result.actual.registry).toEqual(v1);
    expect(result.actual.remote).toBeUndefined();
    expect(evaluateUICompatibility({ registry: v1 }).reason).toBe('contract_required');
  });

  it('requires a declaration and rejects malformed or unsupported registry metadata', () => {
    expect(evaluateUIRegistryCompatibility({}).reason).toBe('contract_required');
    expect(evaluateUIRegistryCompatibility({ registry: null }).reason).toBe('contract_required');
    expect(evaluateUIRegistryCompatibility({ registry: 'bad' }).reason).toBe('contract_malformed');
    expect(evaluateUIRegistryCompatibility({ registry: { hostApi: UI_HOST_API_V1, sdk: 42 } }).reason).toBe('contract_malformed');
    const future = { hostApi: 'inari.ui.v2', sdk: UI_PLUGIN_SDK_RANGE };
    expect(evaluateUIRegistryCompatibility({ registry: future }).reason).toBe('contract_unsupported');
  });
});
