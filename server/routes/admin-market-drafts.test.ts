import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  constants,
  createCipheriv,
  generateKeyPairSync,
  publicEncrypt,
  randomBytes,
} from 'node:crypto';

const db = vi.hoisted(() => ({
  marketProductDraftMask: {
    findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(),
    upsert: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn(),
  },
  marketProduct: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
  marketCategory: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
}));

vi.mock('../../src/lib/prisma', () => ({ prisma: db }));
vi.mock('./admin-market', () => ({ saveMarketProduct: vi.fn() }));
vi.mock('./files', () => ({ uploadRemoteProductImage: vi.fn() }));

import { saveMarketProduct } from './admin-market';
import { uploadRemoteProductImage } from './files';
import {
  importChatGptMarketDraft,
  listChatGptMarketDrafts,
  maskChatGptMarketDraft,
  restoreChatGptMarketDraft,
  uploadChatGptMarketDraftImages,
} from './admin-market-drafts';

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const privatePem = keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

const draft = {
  id: 'draft-test-001',
  reference: 'FKGPT-TEST-ABC-01',
  name: 'Sérum correcteur éclat',
  categorySlug: 'beaute-soins',
  subcategorySlug: null,
  shortDescription: 'Sérum visage pour la routine quotidienne.',
  suggestedPrice: 12000,
  description: 'Un sérum visage destiné à compléter une routine de soins quotidienne.',
  brand: 'Fika Selection',
  tags: ['visage', 'soin'],
  specs: [{ label: 'Contenance', value: '30 ml' }],
  images: ['https://images.example.com/serum.jpg'],
  sourcingType: 'IMPORT' as const,
  availability: 'PREORDER' as const,
  delayLabel: 'Délai à confirmer',
  sources: [],
  missingInfo: [],
  createdAt: '2026-12-07T18:00:00.000Z',
};

function encryptedManifest(productDraft = draft) {
  const aesKey = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', aesKey, iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(productDraft), 'utf8')),
    cipher.final(),
  ]);
  const encryptedKey = publicEncrypt({
    key: keys.publicKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, aesKey);
  return {
    schemaVersion: 2,
    updatedAt: '2026-12-07T18:01:00.000Z',
    drafts: [{
      id: productDraft.id,
      createdAt: productDraft.createdAt,
      encryptedKey: encryptedKey.toString('base64'),
      iv: iv.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    }],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  process.env.FIKA_MARKET_DRAFTS_PRIVATE_KEY_B64 = Buffer.from(privatePem, 'utf8').toString('base64');
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => encryptedManifest(),
  }) as unknown as Response));
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.FIKA_MARKET_DRAFTS_PRIVATE_KEY_B64;
});

describe('file produit ChatGPT — actions réversibles', () => {
  it('masque la proposition en enregistrant son snapshot complet', async () => {
    db.marketProduct.findFirst.mockResolvedValue(null);
    const result = await maskChatGptMarketDraft({ draftId: draft.id });
    expect(result.status).toBe(200);
    expect(db.marketProductDraftMask.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { reference: draft.reference },
      create: expect.objectContaining({ draftId: draft.id, masked: true }),
    }));
  });

  it('réactive une fiche masquée sans supprimer son snapshot', async () => {
    db.marketProductDraftMask.updateMany.mockResolvedValue({ count: 1 });
    const result = await restoreChatGptMarketDraft({ reference: draft.reference });
    expect(result.status).toBe(200);
    expect(db.marketProductDraftMask.updateMany).toHaveBeenCalledWith({
      where: { reference: draft.reference },
      data: { masked: false },
    });
  });

  it('sépare les propositions actives des fiches masquées', async () => {
    db.marketProductDraftMask.findMany.mockResolvedValue([{
      reference: draft.reference, draft, masked: true, draftId: draft.id,
      createdAt: new Date(), updatedAt: new Date(),
    }]);
    db.marketCategory.findMany.mockResolvedValue([]);
    db.marketProduct.findMany.mockResolvedValue([]);
    const result = await listChatGptMarketDrafts();
    expect(result.status).toBe(200);
    expect(result.body.drafts).toEqual([]);
    expect(result.body.maskedDrafts).toHaveLength(1);
  });

  it('retire automatiquement de la file une proposition déjà importée', async () => {
    db.marketProductDraftMask.findMany.mockResolvedValue([]);
    db.marketCategory.findMany.mockResolvedValue([]);
    db.marketProduct.findMany.mockResolvedValue([{
      id: 'product-1', reference: 'SER-COR-ECL', draftReference: draft.reference,
    }]);
    const result = await listChatGptMarketDrafts();
    expect(result.status).toBe(200);
    expect(result.body.drafts).toEqual([]);
  });

  it('téléverse les images dans Supabase et conserve les sources en échec pour une nouvelle tentative', async () => {
    const twoImageDraft = {
      ...draft,
      images: [
        'https://images.example.com/serum-main.jpg',
        'https://images.example.com/serum-detail.jpg',
      ],
    };
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => encryptedManifest(twoImageDraft),
    }) as unknown as Response));
    db.marketProductDraftMask.findFirst.mockResolvedValue(null);
    vi.mocked(uploadRemoteProductImage)
      .mockResolvedValueOnce('https://storage.example.supabase.co/storage/v1/object/public/market-products/products/main.jpg')
      .mockRejectedValueOnce(new Error('Image source inaccessible.'));

    const result = await uploadChatGptMarketDraftImages({ draftId: draft.id });

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, uploadedCount: 1, failedCount: 1 });
    expect(db.marketProductDraftMask.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { reference: draft.reference },
      update: expect.objectContaining({
        masked: false,
        draft: expect.objectContaining({
          images: [
            'https://storage.example.supabase.co/storage/v1/object/public/market-products/products/main.jpg',
            'https://images.example.com/serum-detail.jpg',
          ],
        }),
      }),
    }));
  });

  it('intègre le prix proposé et normalise le délai provisoire sans inventer les coûts', async () => {
    db.marketProductDraftMask.findFirst.mockResolvedValue(null);
    db.marketProduct.findFirst.mockResolvedValue(null);
    db.marketCategory.findUnique.mockResolvedValue({
      id: 'category-1', parentId: null, active: true, archived: false,
    });
    vi.mocked(saveMarketProduct).mockResolvedValue({
      status: 200, body: { ok: true, reference: 'SER-COR-ECL' },
    } as never);
    db.marketProduct.findUnique.mockResolvedValue({
      id: 'product-1', reference: 'SER-COR-ECL',
    });

    const result = await importChatGptMarketDraft({ draftId: draft.id, categoryId: 'category-1' });
    expect(result.status).toBe(200);
    expect(vi.mocked(saveMarketProduct)).toHaveBeenCalledWith(expect.objectContaining({
      draftReference: draft.reference,
      priceSale: 12000,
      supplierPrice: 0,
      estimatedLandedCost: 0,
      delayLabel: 'À confirmer sur WhatsApp',
      active: false,
      archived: false,
      popular: false,
    }));
    expect(db.marketProductDraftMask.deleteMany).toHaveBeenCalledWith({ where: { reference: draft.reference } });
  });
});
