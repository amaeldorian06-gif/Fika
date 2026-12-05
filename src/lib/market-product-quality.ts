export type MarketProductQualityIssue = {
  code: string;
  label: string;
  severity: 'critical' | 'recommended';
};

type ProductQualityInput = {
  name: string;
  categoryId: string;
  subcategoryId: string | null;
  categoryName: string;
  subcategoryName: string | null;
  description: string | null;
  shortDescription: string | null;
  images: string[];
  tags: string[];
  specs: { label: string; value: string }[];
  active: boolean;
  archived: boolean;
};

type CategoryQualityInput = {
  id: string;
  active: boolean;
  archived: boolean;
};

const SHIPPING_COST_COPY = /\b(?:frais|co[uû]t|tarif)\s+(?:de\s+)?(?:transport|livraison)\b|\b(?:transport|livraison)\s*:\s*(?:\d|à\s+confirmer)/iu;
const TECHNICAL_CATALOG = /\b(?:informatique|bureautique|electroniques?|électroniques?|équipements?|equipements?|electromenagers?|électroménagers?|solaires?|ordinateurs?|téléphones?|telephones?|caméras?|cameras?|outillage|agriculture|maintenance)\b/iu;

/**
 * Détecte des problèmes éditoriaux objectifs pour aider l'équipe à relire le
 * catalogue. Les avertissements n'écrivent jamais dans la base et ne masquent
 * ni ne publient automatiquement un produit.
 */
export function getMarketProductQualityIssues(
  product: ProductQualityInput,
  categories: CategoryQualityInput[] = [],
): MarketProductQualityIssue[] {
  const issues: MarketProductQualityIssue[] = [];
  const shortDescription = (product.shortDescription ?? '').trim();
  const description = (product.description ?? '').trim();
  const published = product.active && !product.archived;

  if (shortDescription && SHIPPING_COST_COPY.test(shortDescription)) {
    issues.push({
      code: 'shipping-cost-in-description',
      label: 'Coût de transport dans la description courte',
      severity: 'critical',
    });
  } else if (!shortDescription) {
    issues.push({
      code: 'missing-short-description',
      label: 'Description courte manquante',
      severity: published ? 'critical' : 'recommended',
    });
  }

  if (!description) {
    issues.push({
      code: 'missing-description',
      label: 'Description détaillée à compléter',
      severity: 'recommended',
    });
  }

  if (product.images.length === 0) {
    issues.push({
      code: 'missing-images',
      label: 'Photo à ajouter',
      severity: published ? 'critical' : 'recommended',
    });
  }

  if (product.tags.length === 0) {
    issues.push({
      code: 'missing-tags',
      label: 'Mots-clés à ajouter',
      severity: 'recommended',
    });
  }

  const technicalContext = [product.name, product.categoryName, product.subcategoryName ?? ''].join(' ');
  if (TECHNICAL_CATALOG.test(technicalContext) && product.specs.length === 0) {
    issues.push({
      code: 'missing-technical-specs',
      label: 'Caractéristiques techniques à vérifier',
      severity: 'recommended',
    });
  }

  const category = categories.find((item) => item.id === product.categoryId);
  if (published && category && (!category.active || category.archived)) {
    issues.push({
      code: 'hidden-parent-category',
      label: 'Rayon principal masqué',
      severity: 'critical',
    });
  }

  const subcategory = product.subcategoryId
    ? categories.find((item) => item.id === product.subcategoryId)
    : undefined;
  if (published && product.subcategoryId && subcategory && (!subcategory.active || subcategory.archived)) {
    issues.push({
      code: 'hidden-subcategory',
      label: 'Sous-catégorie masquée',
      severity: 'critical',
    });
  }

  return issues;
}
