import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  marketCategory: { findMany: vi.fn() },
}));

vi.mock('../../src/lib/prisma', () => ({ prisma: db }));

import { assistMarketProduct } from './market-product-assist';

const validDraft = {
  name: 'Lampe solaire rechargeable',
  shortDescription: 'Lampe solaire rechargeable',
  description: 'Lampe avec recharge solaire et USB.',
  brand: null,
  tags: ['solaire', 'éclairage'],
  specs: [{ label: 'Recharge', value: 'Solaire et USB' }],
  categoryId: 'category-lighting',
  sourcingType: 'IMPORT',
  originCountry: 'Chine',
  supplierName: 'Shenzhen Example Ltd',
  supplierPrice: 3500,
  transportCost: null,
  otherImportCosts: null,
  estimatedLandedCost: null,
  priceSale: null,
  delayLabel: 'À confirmer',
  availability: 'PREORDER',
  evidence: ['Prix fournisseur : 3 500 FCFA'],
  missingInfo: ['Coût du transport', 'Délai de livraison'],
};

beforeEach(() => {
  vi.stubEnv('OLLAMA_API_KEY', 'ollama-test-key');
  vi.stubEnv('OLLAMA_MODEL', 'gemma4:31b');
  db.marketCategory.findMany.mockResolvedValue([
    { id: 'category-lighting', name: 'Éclairage' },
  ]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('assistant de préparation des fiches Fika Market avec Ollama Cloud', () => {
  it('appelle Ollama Cloud avec Gemma 4 et valide le JSON côté serveur', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(
      JSON.stringify({ output_text: `\`\`json\\n${JSON.stringify(validDraft)}\\n\`\`\` }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);

    const result = await assistMarketProduct({
      sourceText: 'Lampe solaire rechargeable, prix fournisseur 3 500 FCFA.',
    });

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, draft: validDraft });
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://ollama.com/v1/responses');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer ollama-test-key');

    const request = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(request.model).toBe('gemma4:31b');
    expect(request.temperature).toBe(0);
    expect(request).toHaveProperty('instructions');
    expect(String(request.instructions)).toContain('Schéma JSON obligatoire');
    expect(request).not.toHaveProperty('text');
  });

  it('refuse de contacter un fournisseur IA quand la clé Ollama manque', async () => {
    vi.stubEnv('OLLAMA_API_KEY', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await assistMarketProduct({ sourceText: 'Informations produit suffisamment longues.' });

    expect(result.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejette une réponse qui ne contient pas un objet JSON exploitable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ output_text: 'Je ne peux pas produire cette fiche.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));

    const result = await assistMarketProduct({ sourceText: 'Lampe solaire rechargeable, prix fournisseur 3 500 FCFA.' });

    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ ok: false });
  });
});
