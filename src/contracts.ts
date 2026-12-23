import { intersects, validRange } from 'semver';

export const UI_HOST_API_V1 = 'inari.ui.v1';
export const UI_PLUGIN_SDK_RANGE = '>=0.1.8 <2.0.0';
export const SUPPORTED_UI_HOST_APIS = [UI_HOST_API_V1] as const;

export interface UIContractDeclaration {
  sdk: string;
  hostApi: string;
}

export type UICompatibilityReason =
  | 'contract_required'
  | 'contract_malformed'
  | 'contract_unsupported'
  | 'declaration_mismatch';

interface CompatibilityRequirements {
  hostApis: readonly string[];
  sdkRange: string;
}

interface CompatibilityActual {
  registry?: UIContractDeclaration;
  remote?: UIContractDeclaration;
}

interface UICompatibilityBase {
  required: CompatibilityRequirements;
  actual: CompatibilityActual;
}

export type UICompatibilityResult =
  | (UICompatibilityBase & { status: 'compatible'; reason?: undefined })
  | (UICompatibilityBase & { status: 'incompatible'; reason: UICompatibilityReason });

export interface UICompatibilityInput {
  registry?: unknown;
  remote?: unknown;
  supportedHostApis?: readonly string[];
  supportedSdkRange?: string;
}

export type UIRegistryCompatibilityInput = Pick<
  UICompatibilityInput,
  'registry' | 'supportedHostApis' | 'supportedSdkRange'
>;

type CompatibilityOptions = Pick<UICompatibilityInput, 'supportedHostApis' | 'supportedSdkRange'>;

function requirements(input: CompatibilityOptions): CompatibilityRequirements {
  return {
    hostApis: input.supportedHostApis ?? SUPPORTED_UI_HOST_APIS,
    sdkRange: input.supportedSdkRange ?? UI_PLUGIN_SDK_RANGE,
  };
}

function validRequirements(required: CompatibilityRequirements): boolean {
  return (
    typeof required.sdkRange === 'string' &&
    required.sdkRange.trim().length > 0 &&
    validRange(required.sdkRange) !== null &&
    Array.isArray(required.hostApis) &&
    required.hostApis.length > 0 &&
    required.hostApis.every((hostApi) => typeof hostApi === 'string' && hostApi.trim().length > 0)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validDeclaration(value: unknown): value is UIContractDeclaration {
  return (
    isRecord(value) &&
    typeof value.hostApi === 'string' &&
    value.hostApi.trim().length > 0 &&
    typeof value.sdk === 'string' &&
    value.sdk.trim().length > 0 &&
    validRange(value.sdk) !== null
  );
}

function declaration(value: unknown): UIContractDeclaration | undefined {
  return validDeclaration(value) ? value : undefined;
}

function supported(declarationValue: UIContractDeclaration, required: CompatibilityRequirements): boolean {
  return (
    required.hostApis.includes(declarationValue.hostApi) &&
    intersects(declarationValue.sdk, required.sdkRange)
  );
}

function compatible(
  required: CompatibilityRequirements,
  actual: CompatibilityActual,
): UICompatibilityResult {
  return { status: 'compatible', required, actual };
}

function incompatible(
  required: CompatibilityRequirements,
  actual: CompatibilityActual,
  reason: UICompatibilityReason,
): UICompatibilityResult {
  return { status: 'incompatible', reason, required, actual };
}

export function evaluateUICompatibility(input: UICompatibilityInput): UICompatibilityResult {
  const required = requirements(input);
  const registry = declaration(input.registry);
  const remote = declaration(input.remote);
  const actual = { registry, remote };

  if (!validRequirements(required)) {
    return incompatible(required, actual, 'contract_malformed');
  }
  if (input.registry == null || input.remote == null) {
    return incompatible(required, actual, 'contract_required');
  }
  if (!registry || !remote) {
    return incompatible(required, actual, 'contract_malformed');
  }
  if (registry.hostApi !== remote.hostApi || !intersects(registry.sdk, remote.sdk)) {
    return incompatible(required, actual, 'declaration_mismatch');
  }
  if (!supported(registry, required) || !supported(remote, required)) {
    return incompatible(required, actual, 'contract_unsupported');
  }
  return compatible(required, actual);
}

// Registry preflight is only the pre-download support check. The full
// registry+remote evaluator remains the final mount decision.
export function evaluateUIRegistryCompatibility(
  input: UIRegistryCompatibilityInput,
): UICompatibilityResult {
  const required = requirements(input);
  const registry = declaration(input.registry);
  const actual = { registry };

  if (!validRequirements(required)) {
    return incompatible(required, actual, 'contract_malformed');
  }
  if (input.registry == null) {
    return incompatible(required, actual, 'contract_required');
  }
  if (!registry) {
    return incompatible(required, actual, 'contract_malformed');
  }
  if (!supported(registry, required)) {
    return incompatible(required, actual, 'contract_unsupported');
  }
  return compatible(required, actual);
}
