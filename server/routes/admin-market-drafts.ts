import { z } from 'zod';
import { prisma } from '../../src/lib/prisma';
import { marketChatGptProductInboxSchema } from '../../src/lib/market-product-inbox';
import { decryptMarketChatGptDraft } from '../../src/lib/market-product-inbox-crypto';
import { saveMarketProduct } from './admin-market';

type RouteResult = { status: number; body: Record<string, unknown> };

const INBOX_URL = 'https://raw.githubusercontent.com/amaeldorian06-gif/Fika/fika-market-product-inbox/fika-product-drafts/manifest.json';
const fail = (status: number, message: string): RouteResult => ({ status, body: { ok: false, message } });

const importSchema = z.object({
  draftId: z.string().min(5).max(64),
  categoryId: z.string().min(1).max(60).optional(),
}).strict();

async function readInbox() {
  const response = await fetch(INBOX_URL, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Le canal de brouillons ChatGPT est temporairement indisponible.');

  const raw: unknown = await response.json();
  const parsed = marketChatGptProductInboxSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Le manifeste chiffré de brouillons contient des données invalides.');

  const privateKey = process.env.FIKA_MARKET_DRAFTS_PRIVATE_KEY_B64;
  if (!privateKey) throw new Error('Le déchiffrement de la file ChatGPT n’est pas encore configuré sur le serveur.');

  return {
    updatedAt: parsed.data.updatedAt,
    drafts: parsed.data.drafts.map((envelope) => decryptMarketChatGptDraft(envelope, privateKey)),
  };
}

export async function listChatGptMarketDrafts(): Promise<RouteResult> {
  try {
    const inbox = await readInbox();
    const references = inbox.drafts.map((draft) => draft.reference);
    const [categories, products] = await Promise.all([
      prisma.marketCategory.findMany({ select: { id: true, slug: true, name: true, parentId: true, active: true, archived: true } }),
      references.length
        ? prisma.marketProduct.findMany({ where: { reference: { in: references } }, select: { id: true, reference: true } })
        : Promise.resolve([]),
    ]);
    const result = inbox.drafts.map((draft) => {
      const root = categories.find((category) => category.slug === draft.categorySlug
        && category.parentId === null && category.active && !category.archived);
      const subcategory = root && draft.subcategorySlug
        ? categories.find((category) => category.slug === draft.subcategorySlug
          && category.parentId === root.id && category.active && !category.archived)
        : undefined;
      const existing = products.find((product) => product.reference === draft.reference);
      return {
        ...draft,
        categoryId: root?.id ?? null,
        categoryName: root?.name ?? null,
        subcategoryId: subcategory?.id ?? null,
        subcategoryName: subcategory?.name ?? null,
        existingProductId: existing?.id ?? null,
      };
    });
    return { status: 200, body: { ok: true, updatedAt: inbox.updatedAt, drafts: result } };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de lire la file de brouillons.');
  }
}

export async function importChatGptMarketDraft(body: unknown): Promise<RouteResult> {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'Identifiant de brouillon ou catégorie invalide.');

  try {
    const inbox = await readInbox();
    const draft = inbox.drafts.find((item) => item.id === parsed.data.draftId);
    if (!draft) return fail(404, 'Brouillon introuvable dans la file ChatGPT.');

    const existing = await prisma.marketProduct.findUnique({
      where: { reference: draft.reference },
      select: { id: true },
    });
    if (existing) {
      return { status: 200, body: { ok: true, alreadyImported: true, productId: existing.id, reference: draft.reference } };
    }

    const category = parsed.data.categoryId
      ? await prisma.marketCategory.findUnique({ where: { id: parsed.data.categoryId } })
      : await prisma.marketCategory.findFirst({ where: { slug: draft.categorySlug, parentId: null } });
    if (!category || category.parentId || !category.active || category.archived) {
      return fail(409, 'Sélectionnez une catégorie principale active dans Fika avant de créer le brouillon.');
    }

    const subcategory = draft.subcategorySlug
      ? await prisma.marketCategory.findFirst({
        where: { slug: draft.subcategorySlug, parentId: category.id, active: true, archived: false },
        select: { id: true },
      })
      : null;

    const saved = await saveMarketProduct({
      name: draft.name,
      reference: draft.reference,
      categoryId: category.id,
      subcategoryId: subcategory?.id ?? null,
      description: draft.description,
      shortDescription: draft.shortDescription,
      brand: draft.brand ?? null,
      tags: draft.tags,
      sourcingType: draft.sourcingType ?? null,
      specs: draft.specs,
      images: draft.images,
      priceSale: 0,
      supplierPrice: 0,
      estimatedLandedCost: 0,
      delayLabel: draft.delayLabel ?? null,
      availability: draft.availability,
      active: false,
      archived: false,
      popular: false,
    });
    if (saved.status !== 200) return saved;

    const created = await prisma.marketProduct.findUnique({
      where: { reference: draft.reference },
      select: { id: true },
    });
    if (!created) return fail(500, 'Le brouillon a été traité, mais sa confirmation en base a échoué.');

    return { status: 200, body: { ok: true, imported: true, productId: created.id, reference: draft.reference } };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible d’importer ce brouillon.');
  }
}
