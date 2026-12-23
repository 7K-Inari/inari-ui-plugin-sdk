import { z } from 'zod';

const nameSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9-]*$/, 'name must be kebab-case');

const slotContributionSchema = z.object({
  kind: z.enum([
    'nav-item',
    'catalog-card',
    'cluster-tab',
    'instance-action',
    'form-widget',
    'page',
  ]),
  name: nameSchema,
});

const uiContractSchema = z
  .object({
    sdk: z.string().min(1).refine((value) => value.trim().length > 0, 'sdk must not be blank'),
    hostApi: z.string().min(1).refine((value) => value.trim().length > 0, 'hostApi must not be blank'),
  })
  .passthrough();

const extensionContractsSchema = z
  .object({
    ui: uiContractSchema,
  })
  .passthrough();

export const extensionManifestSchema = z.object({
  name: nameSchema,
  version: z.string().min(1),
  kind: z.literal('ui'),
  title: z.string().optional(),
  description: z.string().optional(),
  contracts: extensionContractsSchema,
  slots: z.array(slotContributionSchema).min(1),
});

export type ExtensionManifestInput = z.input<typeof extensionManifestSchema>;
export type ParsedExtensionManifest = z.output<typeof extensionManifestSchema>;

export function parseExtensionManifest(input: unknown): ParsedExtensionManifest {
  return extensionManifestSchema.parse(input);
}
