import {
  constants,
  createCipheriv,
  generateKeyPairSync,
  publicEncrypt,
  randomBytes,
} from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptMarketChatGptDraft } from './market-product-inbox-crypto';
import {
  marketChatGptProductDraftSchema,
  marketChatGptProductInboxSchema,
  type MarketChatGptProductDraft,
} from './market-product-inbox';

const validDraft: MarketChatGptProductDraft = {
  id: 'ngd-20261205-001-lampe-solaire',
  reference: 'FKGPT-20261205-001',
  name: 'Lampe solaire rechargeable',
  categorySlug: 'equipements-electroniques-et-menagers',
  shortDescription: 'Lampe rechargeable destinée à fournir un éclairage d’appoint.',
  suggestedPrice: 12000,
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

function encryptDraft(draft: MarketChatGptProductDraft) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const aesKey = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', aesKey, iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(draft), 'utf8')),
    cipher.final(),
  ]);
  const encryptedKey = publicEncrypt({
    key: publicKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, aesKey);
  return {
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    envelope: {
      id: draft.id,
      createdAt: draft.createdAt,
      encryptedKey: encryptedKey.toString('base64'),
      iv: iv.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    },
  };
}

describe('market ChatGPT encrypted product inbox', () => {
  it('accepts an optional positive integer suggested price only', () => {
    expect(marketChatGptProductDraftSchema.safeParse(validDraft).success).toBe(true);
    const legacyDraft = { ...validDraft };
    Reflect.deleteProperty(legacyDraft, 'suggestedPrice');
    expect(marketChatGptProductDraftSchema.safeParse(legacyDraft).success).toBe(true);
    expect(marketChatGptProductDraftSchema.safeParse({ ...validDraft, suggestedPrice: -1 }).success).toBe(false);
    expect(marketChatGptProductDraftSchema.safeParse({ ...validDraft, suggestedPrice: 12000.5 }).success).toBe(false);
  });

  it('accepts encrypted envelopes only', () => {
    const { envelope } = encryptDraft(validDraft);
    expect(marketChatGptProductInboxSchema.safeParse({
      schemaVersion: 2, updatedAt: validDraft.createdAt, drafts: [envelope],
    }).success).toBe(true);
    expect(marketChatGptProductInboxSchema.safeParse({
      schemaVersion: 2, updatedAt: validDraft.createdAt, drafts: [validDraft],
    }).success).toBe(false);
  });

  it('rejects duplicate opaque queue IDs', () => {
    const { envelope } = encryptDraft(validDraft);
    expect(marketChatGptProductInboxSchema.safeParse({
      schemaVersion: 2, updatedAt: validDraft.createdAt, drafts: [envelope, envelope],
    }).success).toBe(false);
  });

  it('decrypts and validates the private product draft', () => {
    const { envelope, privateKeyPem } = encryptDraft(validDraft);
    expect(decryptMarketChatGptDraft(
      envelope,
      Buffer.from(privateKeyPem, 'utf8').toString('base64'),
    )).toEqual(validDraft);
  });

  it('rejects ciphertext tampering', () => {
    const { envelope, privateKeyPem } = encryptDraft(validDraft);
    const changed = { ...envelope, ciphertext: envelope.ciphertext.slice(0, -4) + 'AAAA' };
    expect(() => decryptMarketChatGptDraft(
      changed,
      Buffer.from(privateKeyPem, 'utf8').toString('base64'),
    )).toThrow();
  });

  it('rejects mismatched envelope metadata', () => {
    const { envelope, privateKeyPem } = encryptDraft(validDraft);
    expect(() => decryptMarketChatGptDraft(
      { ...envelope, id: 'other-draft-id' },
      Buffer.from(privateKeyPem, 'utf8').toString('base64'),
    )).toThrow();
  });
});
