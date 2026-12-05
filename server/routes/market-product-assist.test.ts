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
      JSON.stringify({ output_text: JSON.stringify(validDraft) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);

    const result = await assistMarketProduct({
      sourceText: 'Lampe solaire rechargeable, marque Example, fournisseur Shenzhen Example Ltd (Chine), Prix fournisseur : 3 500 FCFA.',
    });

    expect(result.status).toBe(200);
    const draft = (result.body as { draft: typeof validDraft }).draft;
    const { missingInfo: expectedMissingInfo, ...expectedDraft } = validDraft;
    expect(draft).toMatchObject(expectedDraft);
    expect(draft.missingInfo).toEqual(expect.arrayContaining(expectedMissingInfo));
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

  it('neutralise tous les prix inventés lorsque la source ne contient aucun montant monétaire', async () => {
    const hallucinatedDraft = {
      ...validDraft,
      supplierPrice: 125000,
      transportCost: 15000,
      otherImportCosts: 5000,
      estimatedLandedCost: 145000,
      priceSale: 175000,
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ output_text: JSON.stringify(hallucinatedDraft) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));

    const result = await assistMarketProduct({
      sourceText: 'Humidimètres numériques pour céréales. Clients visés : commerçants de céréales et producteurs. Utilité : vérifier l’humidité avant le stockage. À valider : méthode de contrôle et prix acceptable.',
    });

    expect(result.status).toBe(200);
    const draft = (result.body as { draft: typeof validDraft }).draft;
    expect(draft.supplierPrice).toBeNull();
    expect(draft.transportCost).toBeNull();
    expect(draft.otherImportCosts).toBeNull();
    expect(draft.estimatedLandedCost).toBeNull();
    expect(draft.priceSale).toBeNull();
  });

  it('refuse les frais et prix de vente inventés même si un prix fournisseur est présent', async () => {
    const hallucinatedDraft = {
      ...validDraft,
      supplierPrice: 3500,
      transportCost: 15000,
      otherImportCosts: 5000,
      estimatedLandedCost: 23500,
      priceSale: 45000,
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ output_text: JSON.stringify(hallucinatedDraft) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));

    const result = await assistMarketProduct({
      sourceText: 'Lampe solaire rechargeable. Prix fournisseur : 3 500 FCFA.',
    });

    expect(result.status).toBe(200);
    const draft = (result.body as { draft: typeof validDraft }).draft;
    expect(draft.supplierPrice).toBe(3500);
    expect(draft.transportCost).toBeNull();
    expect(draft.otherImportCosts).toBeNull();
    expect(draft.estimatedLandedCost).toBeNull();
    expect(draft.priceSale).toBeNull();
  });

  it('valide séparément les montants et calcule le coût rendu côté serveur', async () => {
    const candidate = {
      ...validDraft,
      supplierPrice: 3500,
      transportCost: 1000,
      otherImportCosts: 400,
      estimatedLandedCost: 999999,
      priceSale: 5900,
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ output_text: JSON.stringify(candidate) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));

    const result = await assistMarketProduct({
      sourceText: 'Lampe solaire. Fournisseur : Shenzhen Example Ltd (Chine). Prix fournisseur : 3 500 FCFA ; transport : 1 000 FCFA ; frais de douane : 400 FCFA ; prix de vente : 5 900 FCFA.',
    });

    expect(result.status).toBe(200);
    const draft = (result.body as { draft: typeof validDraft }).draft;
    expect(draft.supplierPrice).toBe(3500);
    expect(draft.transportCost).toBe(1000);
    expect(draft.otherImportCosts).toBe(400);
    expect(draft.estimatedLandedCost).toBe(4900);
    expect(draft.priceSale).toBe(5900);
  });

  it('ne convertit pas implicitement un prix exprimé en devise étrangère', async () => {
    const candidate = { ...validDraft, supplierPrice: 25000, priceSale: 40000 };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ output_text: JSON.stringify(candidate) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));

    const result = await assistMarketProduct({
      sourceText: 'Lampe solaire rechargeable. Prix fournisseur : 25 USD.',
    });

    expect(result.status).toBe(200);
    const draft = (result.body as { draft: typeof validDraft }).draft;
    expect(draft.supplierPrice).toBeNull();
    expect(draft.priceSale).toBeNull();
    expect(draft.missingInfo).toContain('La source contient une devise étrangère : conversion en FCFA à effectuer séparément avec un taux daté.');
  });

  it('explique un refus de facturation Ollama sans exposer de détails sensibles', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: 'payment required' }),
      { status: 402, headers: { 'Content-Type': 'application/json' } },
    )));
    const result = await assistMarketProduct({ sourceText: 'Lampe solaire rechargeable pour éclairage.' });
    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ ok: false });
    expect(String(result.body.message)).toContain('crédits ou de facturation');
  });

  it('distingue un identifiant de modèle introuvable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: 'model not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } },
    )));
    const result = await assistMarketProduct({ sourceText: 'Lampe solaire rechargeable pour éclairage.' });
    expect(result.status).toBe(502);
    expect(String(result.body.message)).toContain('modèle configuré est introuvable');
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
