# inari-ui-plugin-sdk

UI extensions must declare `spec.contracts.ui.sdk` and `spec.contracts.ui.hostApi` in `extension.yaml`. Raw manifests missing `contracts` or `contracts.ui` are rejected. The `createExtension` authoring input may omit this duplicate metadata and stamps the compiling SDK's values into every emitted remote manifest; contradictory explicit values fail at authoring/build time.

The console requires compatible registry and remote declarations before exposing slots. `evaluateUIRegistryCompatibility` provides only the pre-download registry check; `evaluateUICompatibility` remains the final registry+remote decision. Missing, malformed, unsupported, and mismatched declarations are incompatible—there is no legacy mount result.

TypeScript SDK for Inari UI extensions: extension-point blueprints, host APIs, dev harness to run an extension standalone against a dev control plane (plan §6 #7, §5.8, §8.4).

Stack: TypeScript, npm package

## Quickstart

```sh
npm create inari-ui-extension my-extension
cd my-extension && npm install && npm run dev
npm run typecheck && npm run build
```

The build uses the canonical `inari-ui-ext` CLI and emits `dist/remoteEntry.js`; no consumer webpack config or install-time SDK clone/build is needed.

## Writing an extension

```tsx
import { createExtension, NavItemBlueprint, PageBlueprint } from '@7k-inari/ui-plugin-sdk';

export default createExtension({
  manifest: { name: 'my-extension', version: '0.1.0', kind: 'ui' },
  slots: [
    NavItemBlueprint({ name: 'my-nav', title: 'Mine', path: '/mine' }),
    PageBlueprint({ name: 'my-page', path: '/mine', component: MyPage }),
  ],
});
```

## Docs

- [Blueprint contract](docs/blueprints.md) — typed slots, zod manifests
- [Host APIs](docs/host-apis.md) — auth/tenant contexts, API client, design tokens, testing mocks
- [Dev harness](docs/harness.md) — standalone dev against a mock control plane
- [Production build](docs/build.md) — canonical Module Federation remoteEntry.js
- [Shared dependencies](docs/shared-dependencies.md) — React singleton contract

## Package entry points

| Import | Contents |
|---|---|
| `@7k-inari/ui-plugin-sdk` | blueprints, `createExtension`, manifest, host APIs |
| `@7k-inari/ui-plugin-sdk/tokens` | design tokens (TS object) |
| `@7k-inari/ui-plugin-sdk/tokens.css` | design tokens (CSS custom properties) |
| `@7k-inari/ui-plugin-sdk/testing` | mock host contexts for unit tests |
| `@7k-inari/ui-plugin-sdk/harness` | `startDevHarness`, mock control plane |

Part of the **Inari** multi-tenant Internal Developer Platform (GitHub org `7K-Inari`).
Canonical architecture & development plan: [inari-docs/docs/architecture/inari-platform-plan.md](https://github.com/7K-Inari/inari-docs/blob/main/docs/architecture/inari-platform-plan.md)
