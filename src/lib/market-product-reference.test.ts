import { describe, expect, it } from 'vitest';
import { generateMarketProductReferenceBase } from './market-product-reference';

describe('market product reference generation', () => {
  it('uses meaningful words and removes accents and French stop words', () => {
    expect(generateMarketProductReferenceBase('Bonnet de Nuit Satin Double Face Réversible'))
      .toBe('BON-NUI-SAT');
  });

  it('uses the brand first and two product words when a brand is known', () => {
    expect(generateMarketProductReferenceBase('Brosse Lissante Chauffante Céramique', 'GoodTech'))
      .toBe('GOO-BRO-LIS');
  });

  it('does not include numeric model fragments or function words', () => {
    expect(generateMarketProductReferenceBase('Eau de Parfum Arabe Orientale 100 ml'))
      .toBe('EAU-PAR-ARA');
  });

  it('returns a safe fallback when no significant word remains', () => {
    expect(generateMarketProductReferenceBase('de la et'))
      .toBe('PRO');
  });
});
