import { describe, expect, it } from 'vitest';
import { marketChatGptProductInboxSchema } from './market-product-inbox';

const validDraft = {
  id: 'ngd-20261205-001-lampe-solaire',
  reference: 'FKGPT-20261205-001',
  name: 'Lampe solaire rechargeable',
  categorySlug: 'equipements-electroniques-et-menagers',
  shortDescription: 'Lampe rechargeable destinée à fournir un éclairage d’appoint.',
  description: 'Lampe solaire rechargeable pour l’éclairage d’appoint. Les caractéristiques techniques exactes restent à confirmer sur la fiche fabricant.',
  tags: ['éclairage', 'solaire', 'maison'],
  specs: [{ label: 'Alimentation', value: 'Solaire — capacité à confirmer' }],
  images: [],
  availability: 'PREORDER',
  sources: [{
    label: 'Fiche fournisseur',
    url: 'https://example.com/product/solar-lamp',
    supports: 'Identité générale du produit et visuels de présentation.',
  }],
  missingInfo: ['Capacité de la batterie à confirmer.'],
  createdAt: '2026-12-05T10:00:00.000Z',
};

const validInbox = {
  schemaVersion: 1,
  updatedAt: '2026-12-05T10:00:00.000Z',
  drafts: [validDraft],
};

describe('market ChatGPT product inbox contract', () => {
  it('accepts a complete public product draft', () => {
    expect(marketChatGptProductInboxSchema.safeParse(validInbox).success).toBe(true);
  });

  it('rejects supplier economics and other private fields', () => {
    const parsed = marketChatGptProductInboxSchema.safeParse({
      ...validInbox,
      drafts: [{ ...validDraft, supplierPrice: 1200, supplierName: 'Private supplier' }],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects a claim that local stock is already available', () => {
    const parsed = marketChatGptProductInboxSchema.safeParse({
      ...validInbox,
      drafts: [{ ...validDraft, availability: 'AVAILABLE' }],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects insecure image and source URLs', () => {
    const parsed = marketChatGptProductInboxSchema.safeParse({
      ...validInbox,
      drafts: [{ ...validDraft, images: ['http://example.com/photo.jpg'] }],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects a non-Fika internal reference', () => {
    const parsed = marketChatGptProductInboxSchema.safeParse({
      ...validInbox,
      drafts: [{ ...validDraft, reference: 'UNKNOWN-REF' }],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects undeclared fields instead of silently transporting them', () => {
    const parsed = marketChatGptProductInboxSchema.safeParse({
      ...validInbox,
      secret: 'must never be included',
    });
    expect(parsed.success).toBe(false);
  });
});
