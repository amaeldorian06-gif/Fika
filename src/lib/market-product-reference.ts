/**
 * Identifiant catalogue lisible et stable, dérivé du nom du produit.
 * Le serveur ajoute un suffixe uniquement en cas de collision en base.
 */
const STOP_WORDS = new Set([
  'a', 'à', 'au', 'aux', 'avec', 'ce', 'ces', 'dans', 'de', 'des', 'du',
  'elle', 'en', 'et', 'eux', 'il', 'je', 'la', 'le', 'les', 'leur', 'lui',
  'ma', 'mais', 'me', 'meme', 'mes', 'moi', 'mon', 'ne', 'nos', 'notre',
  'nous', 'on', 'ou', 'par', 'pas', 'pour', 'qu', 'que', 'qui', 'sa', 'se',
  'ses', 'son', 'sur', 'ta', 'te', 'tes', 'toi', 'ton', 'tous', 'tout',
  'un', 'une', 'vos', 'votre', 'vous', 'the', 'of', 'and', 'with', 'for',
  'from', 'to', 'a', 'an',
]);

function tokenize(value: string): string[] {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];
}

function significantWords(value: string): string[] {
  const words = tokenize(value).filter((word) => !STOP_WORDS.has(word) && !/^\d+$/.test(word));
  return words.length > 0 ? words : tokenize(value).filter((word) => !/^\d+$/.test(word));
}

const code = (word: string) => word.slice(0, 3).toUpperCase();

/**
 * Exemples : « Brosse Lissante Chauffante » → BRO-LIS-CHA ;
 * avec la marque « GoodTech » → GOO-BRO-LIS.
 * Cette fonction ne réserve pas le code : seule l'API garantit l'unicité.
 */
export function generateMarketProductReferenceBase(name: string, brand?: string | null): string {
  const nameWords = significantWords(name);
  const brandWord = brand?.trim() ? significantWords(brand)[0] : undefined;
  const brandCode = brandWord ? code(brandWord) : undefined;
  const titleWords = brandWord
    ? nameWords.filter((word) => word !== brandWord).slice(0, 2)
    : nameWords.slice(0, 3);
  const parts = [
    ...(brandCode ? [brandCode] : []),
    ...titleWords.map(code),
  ];
  return (parts.length ? parts.join('-') : 'PRO').slice(0, 40);
}
