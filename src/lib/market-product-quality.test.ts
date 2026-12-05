import { describe, expect, it } from 'vitest';
import { getMarketProductQualityIssues } from './market-product-quality';

const completeProduct = {
  name: 'Mini-onduleur DC',
  categoryId: 'electronics',
  subcategoryId: 'network',
  categoryName: 'Équipements électroniques',
  subcategoryName: 'Réseau et accessoires',
  description: 'Description factuelle du produit.',
  shortDescription: 'Alimente un routeur pendant une coupure.',
  images: ['https://example.test/product.jpg'],
  tags: ['routeur', 'énergie'],
  specs: [{ label: 'Sortie', value: '12 V DC' }],
  active: true,
  archived: false,
};

describe('getMarketProductQualityIssues', () => {
  it('ne signale pas une fiche complète', () => {
    expect(getMarketProductQualityIssues(completeProduct)).toEqual([]);
  });

  it('détecte une description courte utilisée pour afficher un coût de transport', () => {
    const issues = getMarketProductQualityIssues({
      ...completeProduct,
      shortDescription: '200F de frais de transport',
    });
    expect(issues.map((issue) => issue.code)).toContain('shipping-cost-in-description');
  });

  it('signale les informations éditoriales manquantes sans bloquer un brouillon', () => {
    const issues = getMarketProductQualityIssues({
      ...completeProduct,
      active: false,
      description: null,
      shortDescription: null,
      images: [],
      tags: [],
      specs: [],
    });
    expect(issues.some((issue) => issue.code === 'missing-short-description' && issue.severity === 'recommended')).toBe(true);
    expect(issues.some((issue) => issue.code === 'missing-description')).toBe(true);
    expect(issues.some((issue) => issue.code === 'missing-images' && issue.severity === 'recommended')).toBe(true);
  });

  it('signale un rayon principal masqué alors que le produit est publié', () => {
    const issues = getMarketProductQualityIssues(completeProduct, [
      { id: 'electronics', active: false, archived: false },
    ]);
    expect(issues.map((issue) => issue.code)).toContain('hidden-parent-category');
  });

  it('signale une sous-catégorie masquée', () => {
    const issues = getMarketProductQualityIssues(completeProduct, [
      { id: 'electronics', active: true, archived: false },
      { id: 'network', active: true, archived: true },
    ]);
    expect(issues.map((issue) => issue.code)).toContain('hidden-subcategory');
  });

  it('signale les caractéristiques absentes pour une fiche technique', () => {
    const issues = getMarketProductQualityIssues({
      ...completeProduct,
      specs: [],
    });
    expect(issues.map((issue) => issue.code)).toContain('missing-technical-specs');
  });
});
