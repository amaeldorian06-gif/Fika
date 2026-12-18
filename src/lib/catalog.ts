import type { Category, Service } from './types';
import { UNIVERSES, SERVICES, POPULAR_ORDER } from './catalog-data';

/**
 * lib/catalog — couche d'accès au catalogue (DTO typés).
 *
 * Contrat stable pour toutes les pages : dans l'app Next.js (P03), ces
 * fonctions deviennent des requêtes Prisma exécutées en Server Components,
 * avec les MÊMES signatures et le MÊME tri (displayOrder, puis slug).
 * Elles lisent ici le dataset canonique partagé avec prisma/seed-catalog.ts.
 */

const byDisplayOrder = (a: Service, b: Service): number =>
  a.displayOrder - b.displayOrder || a.slug.localeCompare(b.slug);

/* --------------------- Photos d'illustration des univers ------------------- */

/**
 * Base publique du stockage d'images — même hôte que les photos produits
 * Fika Market (déjà autorisé par la CSP img-src). Les photos d'univers
 * suivent une convention simple : bucket public « service-univers »,
 * un fichier par univers, nommé <slug>.jpg. Absente ou morte → l'icône
 * habituelle reste affichée (repli gracieux, jamais d'image cassée).
 */
const STORAGE_PUBLIC_BASE = 'https://kwroxvifjnunoihoadbw.supabase.co/storage/v1/object/public';

/**
 * Sélection locale restaurée dans le workspace. Les photos choisies restent
 * ainsi disponibles sans dépendre du bucket Supabase historique. Le stockage
 * public reste en repli pour les nouveaux visuels qui ne sont pas encore
 * empaquetés avec le projet.
 */
const LOCAL_UNIVERSE_IMAGES: Record<string, string> = {
  'maison-travaux': '/service-univers/maison-travaux.webp',
  'reparation-maintenance': '/service-univers/reparation-maintenance.webp',
  'auto-moto': '/service-univers/auto-moto.webp',
  'transport-logistique': '/service-univers/transport-logistique.webp',
  'numerique-documents': '/service-univers/numerique-documents.webp',
};

const LOCAL_SERVICE_IMAGES: Record<string, string> = {
  'intervention-plomberie': '/service-photos/intervention-plomberie.webp',
  'intervention-electricite': '/service-photos/intervention-electricite.webp',
  'travaux-maconnerie': '/service-photos/travaux-maconnerie.webp',
  'peinture-batiment': '/service-photos/peinture-batiment.webp',
  'menuiserie-bois-alu': '/service-photos/menuiserie-bois-alu.webp',
  'soudure-metallerie': '/service-photos/soudure-metallerie.webp',
  'pose-carrelage': '/service-photos/pose-carrelage.webp',
  'toiture-charpente': '/service-photos/toiture-charpente.webp',
  'reparation-telephone': '/service-photos/reparation-telephone.webp',
  'reparation-electromenager': '/service-photos/reparation-electromenager.webp',
  'reparation-informatique': '/service-photos/reparation-informatique.webp',
  'depannage-mecanique-auto': '/service-photos/depannage-mecanique-auto.webp',
  'depannage-moto': '/service-photos/depannage-moto.webp',
  'demenagement-local': '/service-photos/demenagement-local.webp',
  'livraison-courses-express': '/service-photos/livraison-courses-express.webp',
  'creation-cv-professionnel': '/service-photos/creation-cv-professionnel.webp',
  'bureautique-impression': '/service-photos/bureautique-impression.webp',
  'presence-digitale-pro': '/service-photos/presence-digitale-pro.webp',
};

export function universeImage(slug: string): string {
  return LOCAL_UNIVERSE_IMAGES[slug] ?? `${STORAGE_PUBLIC_BASE}/service-univers/${slug}.jpg`;
}

/**
 * Photo réelle d'un service : visuel local restauré si disponible, sinon
 * stockage public (convention historique `<slug>.jpg`). L'appelant gère le
 * repli si aucune image n'est présente.
 */
export function serviceImage(slug: string): string {
  return LOCAL_SERVICE_IMAGES[slug] ?? `${STORAGE_PUBLIC_BASE}/service-photos/${slug}.jpg`;
}

const CATEGORY_ALIASES: Record<string, string> = {
  maison: 'maison-travaux',
  reparation: 'reparation-maintenance',
  transport: 'transport-logistique',
  numerique: 'numerique-documents',
};

/** Tous les univers (catégories) actifs, triés dans l'ordre de présentation. */
export function getCategories(options: { activeOnly?: boolean } = {}): Category[] {
  const { activeOnly = true } = options;
  return UNIVERSES.filter((u) => !activeOnly || u.active !== false);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  const resolvedSlug = CATEGORY_ALIASES[slug] || slug;
  return UNIVERSES.find((u) => u.slug === resolvedSlug);
}

export function getServices(options: { categoryId?: string; activeOnly?: boolean } = {}): Service[] {
  const { categoryId, activeOnly = true } = options;
  const targetCategory = categoryId ? (CATEGORY_ALIASES[categoryId] || categoryId) : undefined;
  return SERVICES
    .filter((s) => (!activeOnly || s.active) && (!targetCategory || s.categoryId === targetCategory))
    .sort(byDisplayOrder);
}

export function getServiceBySlug(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug && s.active);
}

/* --------------------------- Recherche services ---------------------------- */

/**
 * Recherche tolérante et honnête : insensible à la casse ET aux accents
 * (« REPARATION » trouve « Réparation »), multi-mots (chaque mot doit
 * matcher quelque part : « telephone ecran » trouve la réparation téléphone
 * via nom + description), et cherche dans le nom, les descriptions et
 * l'univers du service.
 *
 * Classement : les services dont le NOM contient un mot de la requête
 * passent avant ceux qui ne matchent que par description/univers ; à
 * égalité, l'ordre éditorial (displayOrder) est conservé (sort stable).
 * Requête vide ou blanche → [] (pas de « tout afficher » implicite).
 */
const stripAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function searchServices(rawQuery: string): Service[] {
  const tokens = stripAccents(rawQuery).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const categoryTitles = new Map(getCategories().map((c) => [c.id, stripAccents(c.title)]));
  const scored: { service: Service; nameHit: boolean }[] = [];
  for (const service of getServices()) {
    const name = stripAccents(service.name);
    const short = stripAccents(service.shortDescription);
    const full = stripAccents(service.fullDescription ?? '');
    const category = categoryTitles.get(service.categoryId) ?? '';
    const haystacks = [name, short, full, category];
    if (tokens.every((t) => haystacks.some((h) => h.includes(t)))) {
      scored.push({ service, nameHit: tokens.some((t) => name.includes(t)) });
    }
  }
  return scored
    .sort((a, b) => Number(b.nameHit) - Number(a.nameHit))
    .map((r) => r.service);
}

/** Vedettes d'un univers : featured puis popular, dédupliqué, ordre manuel. */
export function getFeaturedServices(categoryId: string): Service[] {
  const services = getServices({ categoryId });
  const featured = services.filter((s) => s.featured);
  const popular = services.filter((s) => s.popular);
  return [...new Set([...featured, ...popular])];
}

/** Les services « populaires » de la vitrine, dans l'ordre éditorial. */
export function getPopularServices(limit?: number): Service[] {
  const resolved = POPULAR_ORDER
    .map((slug) => getServiceBySlug(slug))
    .filter((s): s is Service => Boolean(s));
  return typeof limit === 'number' ? resolved.slice(0, limit) : resolved;
}


/** Nombre de services actifs par univers (badges catalogue). */
export function getServiceCountByCategory(categoryId: string): number {
  return getServices({ categoryId }).length;
}

/** Équivalent generateStaticParams (Next) : toutes les routes résolubles. */
export function getStaticParams(): { services: string[]; univers: string[] } {
  return {
    services: getServices().map((s) => s.slug),
    univers: getCategories().map((u) => u.slug),
  };
}

/** Résolution par id (composition des packs, liaisons PackageService). */
export function getServiceById(id: string): Service | undefined {
  return SERVICES.find((s) => s.id === id);
}

/* ---------------------------------------------------------------------------
 * EXTENSION MULTI-VILLE (P11) — documentée, non construite.
 *
 * Quand une 2ᵉ ville devient active (ACTIVE_CITIES avec active: true) :
 *  1. Ajouter ses zones dans ZONE_GROUPS_BY_CITY (lib/city.ts) et ses lignes
 *     ServiceCityPrice (seed + CITY_PRICES) — SANS elles, l'UI affiche
 *     « Sur devis » et flagge needsCityPricing() côté admin.
 *  2. Le formulaire /demande re-affiche automatiquement le sélecteur de ville
 *     (masqué tant qu'une seule ville est active).
 *  3. Sélecteur de ville dans le Header : lire getActiveCities(), persister
 *     en URL.
 *  4. URLs prévues : /ville/[citySlug] arborant hero particulier + catalogue
 *     filtré par prix ville. Point d'ancrage ici :
 *       export function getServicesForCity(citySlug) — variantes de
 *       displayPrice(service, getCityPricing(id, citySlug)) + promesse
 *       getDeliveryPromise(citySlug) exacte par ville (lib/site.ts).
 *  5. Ne JAMAIS indexer une ville sans contenu (SEO : une page ville n'existe
 *     que si au moins 1 service est tarifé dans cette ville).
 * ------------------------------------------------------------------------- */
