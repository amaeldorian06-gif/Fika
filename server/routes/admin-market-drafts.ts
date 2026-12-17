import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../src/lib/prisma';
import {
  marketChatGptProductDraftSchema,
  marketChatGptProductInboxSchema,
  type MarketChatGptProductDraft,
} from '../../src/lib/market-product-inbox';
import { decryptMarketChatGptDraft } from '../../src/lib/market-product-inbox-crypto';
import { saveMarketProduct } from './admin-market';
import { uploadRemoteProductImage } from './files';

type RouteResult = { status: number; body: Record<string, unknown> };

const INBOX_URL = 'https://raw.githubusercontent.com/amaeldorian06-gif/Fika/fika-market-product-inbox/fika-product-drafts/manifest.json';
const DEFAULT_DELIVERY_LABEL = 'À confirmer sur WhatsApp';

function normalizeDeliveryLabel(value?: string | null): string {
  const label = value?.trim();
  return label && !/(?:^|\s)à confirmer\b/i.test(label) ? label : DEFAULT_DELIVERY_LABEL;
}
const fail = (status: number, message: string): RouteResult => ({ status, body: { ok: false, message } });

const draftIdSchema = z.object({ draftId: z.string().min(5).max(64) }).strict();
const uploadImagesSchema = draftIdSchema;
const restoreSchema = z.object({
  reference: z.string().min(8).max(40).regex(/^FKGPT-[A-Z0-9-]{6,34}$/),
}).strict();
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

function readStoredDraft(value: unknown): MarketChatGptProductDraft {
  const parsed = marketChatGptProductDraftSchema.safeParse(value);
  if (!parsed.success) throw new Error('Une proposition sauvegardée dans les archives Fika est invalide.');
  return parsed.data;
}

async function findImportedProduct(reference: string) {
  return prisma.marketProduct.findFirst({
    where: { OR: [{ draftReference: reference }, { reference }] },
    select: { id: true, reference: true },
  });
}

/** File active + archives réversibles ; les produits déjà intégrés en sont exclus. */
export async function listChatGptMarketDrafts(): Promise<RouteResult> {
  try {
    let inboxUpdatedAt: string | null = null;
    let inboxDrafts: MarketChatGptProductDraft[] = [];
    let inboxError: string | null = null;
    try {
      const inbox = await readInbox();
      inboxUpdatedAt = inbox.updatedAt;
      inboxDrafts = inbox.drafts;
    } catch (error) {
      inboxError = error instanceof Error ? error.message : 'Le canal ChatGPT est indisponible.';
    }

    const masks = await prisma.marketProductDraftMask.findMany({ orderBy: { updatedAt: 'desc' } });
    if (inboxError && masks.length === 0) return fail(503, inboxError);

    const stored = masks.map((item) => ({
      reference: item.reference,
      draft: readStoredDraft(item.draft),
      masked: item.masked,
    }));

    // Un brouillon réactivé reste récupérable même si le manifeste source a
    // changé ou si sa ligne n'y figure plus.
    const activeByReference = new Map<string, MarketChatGptProductDraft>();
    inboxDrafts.forEach((draft) => activeByReference.set(draft.reference, draft));
    stored.filter((item) => !item.masked).forEach((item) => {
      // Le snapshot Fika prime sur le manifeste source après un téléversement.
      activeByReference.set(item.reference, item.draft);
    });

    const maskedReferences = new Set(stored.filter((item) => item.masked).map((item) => item.reference));
    const maskedDrafts = stored.filter((item) => item.masked).map((item) => item.draft);
    const candidates = [...activeByReference.values()];
    const allDrafts = [...candidates, ...maskedDrafts];
    const references = [...new Set(allDrafts.map((draft) => draft.reference))];

    const [categories, products] = await Promise.all([
      prisma.marketCategory.findMany({
        select: { id: true, slug: true, name: true, parentId: true, active: true, archived: true },
      }),
      references.length
        ? prisma.marketProduct.findMany({
          where: { OR: [{ draftReference: { in: references } }, { reference: { in: references } }] },
          select: { id: true, reference: true, draftReference: true },
        })
        : Promise.resolve([]),
    ]);

    const importedReferences = new Set<string>();
    const importedByReference = new Map<string, { id: string; reference: string }>();
    products.forEach((product) => {
      if (product.reference) {
        importedReferences.add(product.reference);
        importedByReference.set(product.reference, product);
      }
      if (product.draftReference) {
        importedReferences.add(product.draftReference);
        importedByReference.set(product.draftReference, product);
      }
    });

    const enrich = (draft: MarketChatGptProductDraft) => {
      const root = categories.find((category) => category.slug === draft.categorySlug
        && category.parentId === null && !category.archived);
      const subcategory = root && draft.subcategorySlug
        ? categories.find((category) => category.slug === draft.subcategorySlug
          && category.parentId === root.id && !category.archived)
        : undefined;
      const existing = importedByReference.get(draft.reference);
      return {
        ...draft,
        categoryId: root?.id ?? null,
        categoryName: root?.name ?? null,
        subcategoryId: subcategory?.id ?? null,
        subcategoryName: subcategory?.name ?? null,
        existingProductId: existing?.id ?? null,
      };
    };

    const active = candidates.filter((draft) =>
      !maskedReferences.has(draft.reference) && !importedReferences.has(draft.reference));
    const recoverable = maskedDrafts.filter((draft) => !importedReferences.has(draft.reference));

    return {
      status: 200,
      body: {
        ok: true,
        updatedAt: inboxUpdatedAt,
        drafts: active.map(enrich),
        maskedDrafts: recoverable.map(enrich),
        ...(inboxError ? { warning: inboxError } : {}),
      },
    };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de lire la file de brouillons.');
  }
}

/**
 * Téléverse les visuels source d'une fiche ChatGPT dans Supabase et conserve
 * les URL Fika dans son snapshot de file. Aucun produit n'est créé ou publié.
 */
export async function uploadChatGptMarketDraftImages(body: unknown): Promise<RouteResult> {
  const parsed = uploadImagesSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'Identifiant de brouillon invalide.');

  try {
    const stored = await prisma.marketProductDraftMask.findFirst({ where: { draftId: parsed.data.draftId } });
    if (stored?.masked) return fail(409, 'Réactivez cette proposition avant de téléverser ses images.');

    let draft: MarketChatGptProductDraft | undefined;
    if (stored && !stored.masked) draft = readStoredDraft(stored.draft);
    if (!draft) {
      const inbox = await readInbox();
      draft = inbox.drafts.find((item) => item.id === parsed.data.draftId);
    }
    if (!draft) return fail(404, 'Brouillon introuvable dans la file ChatGPT.');
    if (draft.images.length === 0) return fail(422, 'Cette fiche ne contient aucune URL image source. Ajoutez d’abord des images Alibaba/AliExpress à la proposition.');

    const persistedImages: string[] = [];
    const errors: string[] = [];
    let newlyUploadedCount = 0;
    for (const source of draft.images) {
      if (source.includes('/storage/v1/object/public/market-products/')) {
        persistedImages.push(source);
        continue;
      }
      try {
        persistedImages.push(await uploadRemoteProductImage(source));
        newlyUploadedCount += 1;
      } catch (error) {
        // Keep the original URL so the founder can retry this image later.
        persistedImages.push(source);
        errors.push(error instanceof Error ? error.message : 'Téléversement impossible.');
      }
    }

    if (newlyUploadedCount === 0 && persistedImages.every((source) => !source.includes('/storage/v1/object/public/market-products/'))) {
      return { status: 502, body: { ok: false, message: errors[0] ?? 'Aucune image n’a pu être téléversée.', errors } };
    }

    const updatedDraft: MarketChatGptProductDraft = { ...draft, images: [...new Set(persistedImages)].slice(0, 6) };
    await prisma.marketProductDraftMask.upsert({
      where: { reference: draft.reference },
      create: {
        reference: draft.reference,
        draftId: draft.id,
        draft: updatedDraft as unknown as Prisma.InputJsonValue,
        masked: false,
      },
      update: {
        draftId: draft.id,
        draft: updatedDraft as unknown as Prisma.InputJsonValue,
        masked: false,
      },
    });

    return {
      status: 200,
      body: {
        ok: true,
        images: updatedDraft.images,
        uploadedCount: newlyUploadedCount,
        failedCount: errors.length,
        ...(errors.length ? { errors } : {}),
      },
    };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de téléverser les images de cette proposition.');
  }
}

/** Masquage non destructif : le contenu validé est conservé dans la base Fika. */
export async function maskChatGptMarketDraft(body: unknown): Promise<RouteResult> {
  const parsed = draftIdSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'Identifiant de brouillon invalide.');

  try {
    const stored = await prisma.marketProductDraftMask.findFirst({
      where: { draftId: parsed.data.draftId },
    });
    let draft: MarketChatGptProductDraft | undefined;
    if (stored && !stored.masked) draft = readStoredDraft(stored.draft);
    if (!draft) {
      try {
        const inbox = await readInbox();
        draft = inbox.drafts.find((item) => item.id === parsed.data.draftId);
      } catch {
        // Un item réactivé depuis les archives reste masquable sans le manifeste.
      }
    }
    if (!draft && stored) draft = readStoredDraft(stored.draft);
    if (!draft) return fail(404, 'Proposition introuvable dans la file et les archives Fika.');

    const imported = await findImportedProduct(draft.reference);
    if (imported) return fail(409, 'Cette proposition a déjà été intégrée au catalogue.');

    await prisma.marketProductDraftMask.upsert({
      where: { reference: draft.reference },
      create: {
        reference: draft.reference,
        draftId: draft.id,
        draft: draft as unknown as Prisma.InputJsonValue,
        masked: true,
      },
      update: {
        draftId: draft.id,
        draft: draft as unknown as Prisma.InputJsonValue,
        masked: true,
      },
    });
    return { status: 200, body: { ok: true, masked: true, reference: draft.reference } };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de masquer cette proposition.');
  }
}

/** Réactivation : le snapshot demeure stocké et retourne dans la file active. */
export async function restoreChatGptMarketDraft(body: unknown): Promise<RouteResult> {
  const parsed = restoreSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'Référence de proposition invalide.');

  try {
    const result = await prisma.marketProductDraftMask.updateMany({
      where: { reference: parsed.data.reference },
      data: { masked: false },
    });
    if (result.count === 0) return fail(404, 'Cette proposition masquée est introuvable dans les archives.');
    return { status: 200, body: { ok: true, restored: true, reference: parsed.data.reference } };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de réactiver cette proposition.');
  }
}

/**
 * Transfert en masse de la file ChatGPT vers le catalogue comme brouillons masqués.
 * Les catégories existantes et non archivées sont acceptées même si elles ne sont
 * pas encore visibles dans la boutique. Aucune fiche ni catégorie n'est publiée.
 * Les erreurs individuelles laissent la proposition dans la file pour reprise.
 */
export async function importAllChatGptMarketDrafts(): Promise<RouteResult> {
  try {
    let inboxDrafts: MarketChatGptProductDraft[] = [];
    let inboxError: string | null = null;
    try {
      inboxDrafts = (await readInbox()).drafts;
    } catch (error) {
      inboxError = error instanceof Error ? error.message : 'Le canal ChatGPT est indisponible.';
    }

    const masks = await prisma.marketProductDraftMask.findMany({ orderBy: { updatedAt: 'desc' } });
    const activeSnapshots = new Map<string, MarketChatGptProductDraft>();
    const maskedReferences = new Set<string>();
    for (const item of masks) {
      const draft = readStoredDraft(item.draft);
      if (item.masked) maskedReferences.add(item.reference);
      else activeSnapshots.set(item.reference, draft);
    }
    if (inboxError && activeSnapshots.size === 0) return fail(503, inboxError);

    // Le snapshot Fika prime sur la source et reste exploitable si la ligne source
    // a été retirée ou si le manifeste est temporairement indisponible.
    const candidates = new Map<string, MarketChatGptProductDraft>();
    for (const draft of inboxDrafts) {
      candidates.set(draft.reference, activeSnapshots.get(draft.reference) ?? draft);
    }
    for (const [reference, draft] of activeSnapshots) {
      if (!candidates.has(reference)) candidates.set(reference, draft);
    }

    const [categories, existingProducts] = await Promise.all([
      prisma.marketCategory.findMany({
        select: { id: true, slug: true, parentId: true, archived: true },
      }),
      candidates.size
        ? prisma.marketProduct.findMany({
          where: {
            OR: [
              { draftReference: { in: [...candidates.keys()] } },
              { reference: { in: [...candidates.keys()] } },
            ],
          },
          select: { id: true, reference: true, draftReference: true },
        })
        : Promise.resolve([]),
    ]);

    const alreadyImported = new Set<string>();
    for (const product of existingProducts) {
      if (product.draftReference) alreadyImported.add(product.draftReference);
      if (product.reference) alreadyImported.add(product.reference);
    }

    const roots = new Map(categories
      .filter((category) => category.parentId === null && !category.archived)
      .map((category) => [category.slug, category]));
    const results: Array<{ reference: string; name: string; status: 'imported' | 'already_imported' | 'skipped'; reason?: string }> = [];
    let importedCount = 0;
    let alreadyImportedCount = 0;
    let skippedCount = 0;

    for (const draft of candidates.values()) {
      if (maskedReferences.has(draft.reference)) continue;

      if (alreadyImported.has(draft.reference)) {
        await prisma.marketProductDraftMask.deleteMany({ where: { reference: draft.reference } });
        alreadyImportedCount += 1;
        results.push({ reference: draft.reference, name: draft.name, status: 'already_imported' });
        continue;
      }

      const category = roots.get(draft.categorySlug);
      if (!category) {
        skippedCount += 1;
        results.push({
          reference: draft.reference,
          name: draft.name,
          status: 'skipped',
          reason: 'Catégorie principale absente ou archivée : la proposition reste dans la file.',
        });
        continue;
      }

      const subcategory = draft.subcategorySlug
        ? categories.find((item) => item.slug === draft.subcategorySlug
          && item.parentId === category.id && !item.archived)
        : null;

      const saved = await saveMarketProduct({
        name: draft.name,
        draftReference: draft.reference,
        categoryId: category.id,
        subcategoryId: subcategory?.id ?? null,
        description: draft.description,
        shortDescription: draft.shortDescription,
        brand: draft.brand ?? null,
        tags: draft.tags,
        sourcingType: draft.sourcingType ?? null,
        specs: draft.specs,
        images: draft.images,
        priceSale: draft.suggestedPrice ?? 0,
        supplierPrice: 0,
        estimatedLandedCost: 0,
        delayLabel: normalizeDeliveryLabel(draft.delayLabel),
        availability: draft.availability,
        active: false,
        archived: false,
        popular: false,
      });

      if (saved.status !== 200) {
        skippedCount += 1;
        const body = saved.body as { message?: string };
        results.push({
          reference: draft.reference,
          name: draft.name,
          status: 'skipped',
          reason: body.message ?? 'La création du brouillon a été refusée.',
        });
        continue;
      }

      const created = await prisma.marketProduct.findUnique({
        where: { draftReference: draft.reference },
        select: { id: true, reference: true },
      });
      if (!created) {
        skippedCount += 1;
        results.push({
          reference: draft.reference,
          name: draft.name,
          status: 'skipped',
          reason: 'Le produit créé n’a pas pu être confirmé en base.',
        });
        continue;
      }

      await prisma.marketProductDraftMask.deleteMany({ where: { reference: draft.reference } });
      importedCount += 1;
      results.push({ reference: draft.reference, name: draft.name, status: 'imported' });
    }

    return {
      status: 200,
      body: {
        ok: true,
        importedCount,
        alreadyImportedCount,
        skippedCount,
        totalConsidered: results.length,
        results,
        ...(inboxError ? { warning: inboxError } : {}),
      },
    };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible de transférer la file ChatGPT vers les brouillons.');
  }
}

export async function importChatGptMarketDraft(body: unknown): Promise<RouteResult> {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'Identifiant de brouillon ou catégorie invalide.');

  try {
    const stored = await prisma.marketProductDraftMask.findFirst({
      where: { draftId: parsed.data.draftId },
    });
    if (stored?.masked) return fail(409, 'Cette proposition est masquée. Réactivez-la avant de l’intégrer.');

    let draft: MarketChatGptProductDraft | undefined;
    if (stored && !stored.masked) draft = readStoredDraft(stored.draft);
    if (!draft) {
      try {
        const inbox = await readInbox();
        draft = inbox.drafts.find((item) => item.id === parsed.data.draftId);
      } catch {
        // L'import d'une proposition réactivée peut s'appuyer sur son snapshot.
      }
    }
    if (!draft && stored) draft = readStoredDraft(stored.draft);
    if (!draft) return fail(404, 'Brouillon introuvable dans la file ChatGPT.');

    const existing = await findImportedProduct(draft.reference);
    if (existing) {
      await prisma.marketProductDraftMask.deleteMany({ where: { reference: draft.reference } });
      return {
        status: 200,
        body: { ok: true, alreadyImported: true, productId: existing.id, reference: existing.reference },
      };
    }

    const category = parsed.data.categoryId
      ? await prisma.marketCategory.findUnique({ where: { id: parsed.data.categoryId } })
      : await prisma.marketCategory.findFirst({ where: { slug: draft.categorySlug, parentId: null } });
    if (!category || category.parentId || category.archived) {
      return fail(409, 'La catégorie principale correspondante est introuvable ou archivée dans Fika.');
    }

    const subcategory = draft.subcategorySlug
      ? await prisma.marketCategory.findFirst({
        where: { slug: draft.subcategorySlug, parentId: category.id, archived: false },
        select: { id: true },
      })
      : null;

    const saved = await saveMarketProduct({
      name: draft.name,
      draftReference: draft.reference,
      categoryId: category.id,
      subcategoryId: subcategory?.id ?? null,
      description: draft.description,
      shortDescription: draft.shortDescription,
      brand: draft.brand ?? null,
      tags: draft.tags,
      sourcingType: draft.sourcingType ?? null,
      specs: draft.specs,
      images: draft.images,
      priceSale: draft.suggestedPrice ?? 0,
      supplierPrice: 0,
      estimatedLandedCost: 0,
      delayLabel: normalizeDeliveryLabel(draft.delayLabel),
      availability: draft.availability,
      active: false,
      archived: false,
      popular: false,
    });
    if (saved.status !== 200) {
      // Garde idempotente en cas de double clic ou de requêtes simultanées.
      const duplicate = await findImportedProduct(draft.reference);
      if (duplicate) {
        await prisma.marketProductDraftMask.deleteMany({ where: { reference: draft.reference } });
        return {
          status: 200,
          body: { ok: true, alreadyImported: true, productId: duplicate.id, reference: duplicate.reference },
        };
      }
      return saved;
    }

    const created = await prisma.marketProduct.findUnique({
      where: { draftReference: draft.reference },
      select: { id: true, reference: true },
    });
    if (!created) return fail(500, 'Le brouillon a été traité, mais sa confirmation en base a échoué.');

    await prisma.marketProductDraftMask.deleteMany({ where: { reference: draft.reference } });
    return {
      status: 200,
      body: { ok: true, imported: true, productId: created.id, reference: created.reference },
    };
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : 'Impossible d’importer ce brouillon.');
  }
}
