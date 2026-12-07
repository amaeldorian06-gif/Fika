import { z } from 'zod';

const webUrlSchema = z.string().url().max(500).refine(
  (value) => value.startsWith('https://'),
  'Seules les URL HTTPS sont acceptées.',
);

/** Plaintext shape is validated only after server-side decryption. */
export const marketChatGptProductDraftSchema = z.object({
  id: z.string().min(5).max(64).regex(/^[a-z0-9][a-z0-9-]+$/),
  reference: z.string().min(8).max(40).regex(/^FKGPT-[A-Z0-9-]{6,34}$/),
  name: z.string().trim().min(2).max(120),
  categorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  subcategorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).nullable().optional(),
  shortDescription: z.string().trim().min(3).max(160),
  /** Founder-approved pricing proposal; applied only on explicit draft import, never publication. */
  suggestedPrice: z.number().int().min(1).max(100_000_000).nullable().optional(),
  description: z.string().trim().min(20).max(3000),
  brand: z.string().trim().max(80).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  specs: z.array(z.object({
    label: z.string().trim().min(1).max(80),
    value: z.string().trim().min(1).max(200),
  }).strict()).max(12).default([]),
  images: z.array(webUrlSchema).max(6).default([]),
  sourcingType: z.enum(['LOCAL', 'NATIONAL', 'IMPORT', 'PARTNER']).nullable().optional(),
  availability: z.enum(['PREORDER', 'UNAVAILABLE']).default('PREORDER'),
  delayLabel: z.string().trim().max(120).nullable().optional(),
  sources: z.array(z.object({
    label: z.string().trim().min(2).max(120),
    url: webUrlSchema,
    supports: z.string().trim().min(4).max(240),
  }).strict()).max(8).default([]),
  missingInfo: z.array(z.string().trim().min(3).max(180)).max(20).default([]),
  createdAt: z.string().min(10).max(40),
}).strict();

const base64Schema = z.string().min(16).max(100_000).regex(/^[A-Za-z0-9+/]+={0,2}$/);

export const marketChatGptEncryptedDraftSchema = z.object({
  id: z.string().min(5).max(64).regex(/^[a-z0-9][a-z0-9-]+$/),
  createdAt: z.string().min(10).max(40),
  encryptedKey: base64Schema.max(1024),
  iv: z.string().length(16).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  authTag: z.string().length(24).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  ciphertext: base64Schema.max(50_000),
}).strict();

export const marketChatGptProductInboxSchema = z.object({
  schemaVersion: z.literal(2),
  updatedAt: z.string().min(10).max(40),
  drafts: z.array(marketChatGptEncryptedDraftSchema).max(250),
}).strict().superRefine((inbox, context) => {
  const seen = new Set<string>();
  inbox.drafts.forEach((draft, index) => {
    if (seen.has(draft.id)) {
      context.addIssue({ code: 'custom', path: ['drafts', index, 'id'], message: 'Identifiant de brouillon dupliqué.' });
    }
    seen.add(draft.id);
  });
});

export type MarketChatGptProductDraft = z.infer<typeof marketChatGptProductDraftSchema>;
export type MarketChatGptEncryptedDraft = z.infer<typeof marketChatGptEncryptedDraftSchema>;
export type MarketChatGptProductInbox = z.infer<typeof marketChatGptProductInboxSchema>;
