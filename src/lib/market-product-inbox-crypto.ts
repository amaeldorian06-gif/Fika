import { constants, createDecipheriv, privateDecrypt } from 'node:crypto';
import {
  marketChatGptProductDraftSchema,
  type MarketChatGptEncryptedDraft,
  type MarketChatGptProductDraft,
} from './market-product-inbox';

export function decryptMarketChatGptDraft(
  envelope: MarketChatGptEncryptedDraft,
  privateKeyBase64: string,
): MarketChatGptProductDraft {
  if (!privateKeyBase64.trim()) throw new Error('La clé privée de la file produit est absente.');

  const privateKeyPem = Buffer.from(privateKeyBase64, 'base64').toString('utf8');
  const aesKey = privateDecrypt({
    key: privateKeyPem,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, Buffer.from(envelope.encryptedKey, 'base64'));

  if (aesKey.length !== 32) throw new Error('La clé de chiffrement du brouillon est invalide.');

  const decipher = createDecipheriv('aes-256-gcm', aesKey, Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64'));
  const cleartext = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');

  let json: unknown;
  try {
    json = JSON.parse(cleartext);
  } catch {
    throw new Error('Le contenu déchiffré du brouillon est invalide.');
  }

  const parsed = marketChatGptProductDraftSchema.safeParse(json);
  if (!parsed.success) throw new Error('Le brouillon déchiffré ne respecte pas le contrat Fika.');
  if (parsed.data.id !== envelope.id || parsed.data.createdAt !== envelope.createdAt) {
    throw new Error('Les métadonnées du brouillon ne correspondent pas au contenu chiffré.');
  }
  return parsed.data;
}
