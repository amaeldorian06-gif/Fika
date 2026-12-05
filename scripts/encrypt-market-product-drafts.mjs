#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createCipheriv, publicEncrypt, constants, randomBytes } from 'node:crypto';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: node scripts/encrypt-market-product-drafts.mjs <plain-manifest.json>');
  process.exit(2);
}

const publicKey = readFileSync(new URL('../docs/fika-market/product-inbox-public-key.pem', import.meta.url), 'utf8');
const input = JSON.parse(readFileSync(inputPath, 'utf8'));
if (input.schemaVersion !== 1 || !Array.isArray(input.drafts) || input.drafts.length > 250) {
  throw new Error('Le manifeste source doit être de version 1 et contenir au plus 250 fiches.');
}

const drafts = input.drafts.map((draft) => {
  const plaintext = Buffer.from(JSON.stringify(draft), 'utf8');
  const aesKey = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', aesKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const encryptedKey = publicEncrypt({
    key: publicKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, aesKey);
  return {
    id: draft.id,
    createdAt: draft.createdAt,
    encryptedKey: encryptedKey.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
});

process.stdout.write(JSON.stringify({
  schemaVersion: 2,
  updatedAt: input.updatedAt ?? new Date().toISOString(),
  drafts,
}, null, 2) + '\n');
