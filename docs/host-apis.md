# Host APIs

## Required contract metadata

`inari.ui.v1` covers the six blueprint slot kinds, host APIs, invocation/token behavior, shared singletons, and design tokens. Declare it together with the compiled SDK range in `extension.yaml`:

```yaml
spec:
  contracts:
    ui:
      sdk: ">=0.1.8 <2.0.0"
      hostApi: "inari.ui.v1"
```

Raw manifests must contain `contracts` and `contracts.ui`. `createExtension` retains an authoring convenience: it stamps the compiling SDK's metadata when omitted and rejects contradictory explicit values before schema validation completes.

The host uses `evaluateUIRegistryCompatibility` for the pre-download registry check, without inventing remote metadata, and `evaluateUICompatibility` for the final registry+remote mount decision. Missing either declaration is `contract_required`; malformed values, unsupported versions, and registry/remote disagreement remain distinct incompatible results. No legacy warning-only mount remains. Future UI majors use a published v1+v2 overlap; unknown additive v1 metadata remains forward-compatible.

## Auth context

```tsx
import { AuthProvider, useAuth, usePrincipal } from '@7k-inari/ui-plugin-sdk';
```

`AuthState = { principal: Principal | null; getToken(): Promise<string|undefined> | string | undefined }`. The host wraps remotes in `AuthProvider`. `Principal = { subject, displayName, groups }`.

## Tenant context

```tsx
import { TenantProvider, useTenant, createTenantState } from '@7k-inari/ui-plugin-sdk';
```

`TenantState = { current, available, switchTenant(orgId, team?), onTenantChange(listener) }`. `onTenantChange` returns an unsubscribe function; events carry `{ previous, current }`. `createTenantState` implements the default host-side store (used by the harness shell and tests).

## Typed API client

```ts
import { ApiClient } from '@7k-inari/ui-plugin-sdk';
const api = new ApiClient({ baseUrl, getToken });
```

Thin typed wrapper over the control-plane REST surface: clusters, catalog items, resource instances, approvals. Resource interfaces are `@inari-api`-aligned minimal projections and will be swapped for generated OpenAPI types when `inari-api` ships its TS client. Errors surface as `ApiError` with `status`.

## Extension invocation & typed errors

```ts
import { ApiClient, isExtensionApiError, SessionExpiredError } from '@7k-inari/ui-plugin-sdk';
await api.invokeExtension('my-ext', '/path', { method: 'POST', body: { ... } });
```

`invokeExtension` calls the authenticated proxy path `/api/extensions/<name>/*` and throws a typed `ExtensionApiError` (subclass of `ApiError`) on failure. It resolves `getToken` on every call, encodes the extension name, preserves nested paths/query strings, and rejects protocol-relative paths, dot segments, backslashes, and control characters before making a request. Do not build proxy URLs or attach bearer tokens with a consumer-owned fetch helper.

Both the canonical flat proxy error (`detail` + `code`) and existing nested `error` envelopes are supported. For `reauth_required`, the SDK reads the provider from `X-Inari-Reauth` when the body has no re-auth metadata. Discriminate via the `kind` literal (safe across Module Federation realms) or `instanceof`:

| `kind` | class | meaning | `retryable` |
| --- | --- | --- | --- |
| `session-expired` | `SessionExpiredError` | user session/extension token expired; host should run zero-prompt SSO bootstrap and retry once | `true` |
| `downstream-denied` | `DownstreamDeniedError` | upstream provider (e.g. git host) denied the operation | `false` |
| `fga-denied` | `FgaDeniedError` | Inari OpenFGA authorization denied | `false` |
| `exchange-failed` | `ExchangeFailedError` | token exchange / auth-model failure server-side | `false` |
| `extension-failure` | `ExtensionFailureError` | generic/unknown extension failure | `false` |

Metadata for re-auth flows: `requestId`, `extension`, and (for `session-expired`) `reauth: { provider?, hint? }`. Only whitelisted, non-sensitive fields are copied from the server error body — tokens, authorization headers, cookies, and upstream payloads are never exposed on error objects. The SDK never acquires or stores credentials; re-auth and retry are orchestrated by the host (`inari-ui`).

## Design tokens

```ts
import { tokens } from '@7k-inari/ui-plugin-sdk/tokens';
import '@7k-inari/ui-plugin-sdk/tokens.css';
```

TS object plus CSS custom properties (`--inari-*`), light theme by default, dark overrides under `[data-theme='dark']` (spec §8.1).

## Testing

`@7k-inari/ui-plugin-sdk/testing` exports `mockPrincipal`, `mockAuthState`, `mockTenantState`, `mockApiClient`, `mockSlotContext`, `mockExtensionError` for extension unit tests.
