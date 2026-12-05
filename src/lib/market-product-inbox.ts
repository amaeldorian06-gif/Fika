import { z } from 'zod';

/**
 * Public-only handoff contract between ChatGPT and the Fika Market admin.
 * Never add supplier contacts, purchase prices, transport costs, landed costs,
 * margins, access tokens or customer data to this feed.
 */
const webUrlSchema = z.string().url().max(500).refine(
  (value) => value.startsWith('https://'),
  'Seules les URL HTTPS sont acceptées.',
);

export const marketChatGptProductDraftSchema = z.object({
  id: z.string().min(5).max(64).regex(/^[a-z0-9][a-z0-9-]+$/),
  reference: z.string().min(8).max(40).regex(/^FKGPT-[A-Z0-9-]{6,34}$/),
  name: z.string().trim().min(2).max(120),
  categorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  subcategorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).nullable().optional(),
  shortDescription: z.string().trim().min(3).max(160),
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

export const marketChatGptProductInboxSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().min(10).max(40),
  drafts: z.array(marketChatGptProductDraftSchema).max(250),
}).strict();

export type MarketChatGptProductDraft = z.infer<typeof marketChatGptProductDraftSchema>;
export type MarketChatGptProductInbox = z.infer<typeof marketChatGptProductInboxSchema>;
