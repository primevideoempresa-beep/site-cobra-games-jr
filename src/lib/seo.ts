import type { PublicGameItem } from '../services/catalogService';

export const SITE_NAME = 'Cobra Games Jr';
export const SITE_BRAND_UPPER = 'COBRA GAMES JR';
export const DEFAULT_SITE_URL = 'https://cobra-games-jr.vercel.app';
export const SITE_EMAIL = 'suportecobragamesjr@gmail.com';
export const SITE_LANGUAGE = 'pt-BR';
export const SITE_LOCALE = 'pt_BR';

export function getSiteUrl(): string {
  const envUrl = (import.meta as any)?.env?.VITE_SITE_URL;
  if (typeof envUrl === 'string' && /^https?:\/\/[^/\s]+/i.test(envUrl.trim())) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return DEFAULT_SITE_URL;
}

export function buildAbsoluteUrl(pathOrUrl?: string): string {
  const base = getSiteUrl();
  if (!pathOrUrl) return `${base}/`;
  const trimmed = pathOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${base}${trimmed}`;
  return `${base}/${trimmed}`;
}

export function getDefaultOgImageUrl(): string {
  return buildAbsoluteUrl('/og-image.jpg');
}

export function resolveShareImageUrl(rawImage?: string): string {
  if (!rawImage || typeof rawImage !== 'string') return getDefaultOgImageUrl();
  const trimmed = rawImage.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return getDefaultOgImageUrl();
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return buildAbsoluteUrl(trimmed);
  return getDefaultOgImageUrl();
}

export function slugifyText(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function getGameSlug(game: Pick<PublicGameItem, 'id' | 'title'>): string {
  const titleSlug = slugifyText(game.title);
  if (titleSlug) return titleSlug;
  return slugifyText(game.id) || 'jogo';
}

export function getGameCanonicalPath(game: Pick<PublicGameItem, 'id' | 'title'>): string {
  return `/game/${encodeURIComponent(game.id)}`;
}

export function getGameFriendlyPath(game: Pick<PublicGameItem, 'id' | 'title'>): string {
  return `/jogo/${encodeURIComponent(getGameSlug(game))}`;
}

export function getCategorySlug(category: string): string {
  const slug = slugifyText(category);
  return slug || 'geral';
}

export function truncateSeoText(text: string, maxLength: number): string {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  const slice = cleaned.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLength * 0.65) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:\-–—]+$/, '')}…`;
}

export function getGamePlatforms(game: Partial<PublicGameItem>): string[] {
  const platforms: string[] = [];
  if (game.iframeUrl) platforms.push('Navegador Web');
  if (game.playStoreUrl) platforms.push('Android (Google Play)');
  if (game.appStoreUrl) platforms.push('iOS (App Store)');
  if (platforms.length === 0) platforms.push('Navegador Web', 'Dispositivos Móveis');
  return platforms;
}

export function getGameImageAlt(game: Pick<PublicGameItem, 'title' | 'category'>): string {
  const title = String(game.title || 'Jogo online').trim();
  const category = String(game.category || 'Jogos online').trim();
  return `Capa do jogo ${title} — ${category} grátis no ${SITE_NAME}`;
}

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  canonicalUrl?: string;
  keywords?: string[];
  robots?: string;
  ogType?: 'website' | 'article';
  image?: string;
  imageAlt?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

export interface GameSeoBundle extends SeoConfig {
  friendlySlug: string;
  friendlyUrl: string;
  canonicalUrl: string;
  imageAlt: string;
  platforms: string[];
  keywords: string[];
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildOrganizationSchema(): Record<string, any> {
  const siteUrl = getSiteUrl();
  return {
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    alternateName: SITE_BRAND_UPPER,
    url: `${siteUrl}/`,
    logo: {
      '@type': 'ImageObject',
      url: buildAbsoluteUrl('/favicon-512.png'),
      width: 512,
      height: 512,
    },
    image: getDefaultOgImageUrl(),
    description:
      'Portal brasileiro de jogos online grátis para navegador e celular. Descubra, jogue sem baixar e encontre links oficiais para Android e iOS no Cobra Games Jr.',
    email: SITE_EMAIL,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SITE_EMAIL,
      availableLanguage: ['Portuguese'],
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'BR',
    },
  };
}

export function buildWebSiteSchema(): Record<string, any> {
  const siteUrl = getSiteUrl();
  return {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    alternateName: `${SITE_BRAND_UPPER} — Jogos Online Grátis`,
    url: `${siteUrl}/`,
    inLanguage: SITE_LANGUAGE,
    publisher: { '@id': `${siteUrl}/#organization` },
    description:
      'Descubra jogos online grátis para jogar no navegador sem baixar e baixar jogos gratuitos para Android e celular no Cobra Games Jr.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildWebPageSchema(params: {
  path: string;
  name: string;
  description: string;
  type?: 'WebPage' | 'CollectionPage' | 'ContactPage' | 'AboutPage';
  dateModified?: string;
}): Record<string, any> {
  const siteUrl = getSiteUrl();
  const url = buildAbsoluteUrl(params.path);
  return {
    '@type': params.type || 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: params.name,
    description: params.description,
    inLanguage: SITE_LANGUAGE,
    isPartOf: { '@id': `${siteUrl}/#website` },
    ...(params.dateModified ? { dateModified: params.dateModified } : {}),
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, any> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export function buildItemListSchema(params: {
  name: string;
  description?: string;
  items: Array<{ name: string; path: string; image?: string }>;
}): Record<string, any> {
  return {
    '@type': 'ItemList',
    name: params.name,
    ...(params.description ? { description: params.description } : {}),
    numberOfItems: params.items.length,
    itemListElement: params.items.slice(0, 30).map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: buildAbsoluteUrl(item.path),
      ...(item.image ? { image: resolveShareImageUrl(item.image) } : {}),
    })),
  };
}

export function buildArticleSchema(params: {
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  image?: string;
  keywords?: string[];
}): Record<string, any> {
  const siteUrl = getSiteUrl();
  const url = buildAbsoluteUrl(params.path);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: params.headline,
    description: params.description,
    image: resolveShareImageUrl(params.image),
    inLanguage: SITE_LANGUAGE,
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    author: { '@id': `${siteUrl}/#organization` },
    publisher: { '@id': `${siteUrl}/#organization` },
    ...(params.keywords && params.keywords.length > 0
      ? { keywords: params.keywords.join(', ') }
      : {}),
  };
}

export function buildFaqSchema(
  items: Array<{ question: string; answer: string }>
): Record<string, any> {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildGameSeo(game: PublicGameItem): GameSeoBundle {
  const siteUrl = getSiteUrl();
  const titleText = String(game.title || 'Jogo Online').trim();
  const categoryText = String(game.category || 'Arcade').trim();
  const categorySlug = getCategorySlug(categoryText);
  const canonicalPath = getGameCanonicalPath(game);
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);
  const friendlySlug = getGameSlug(game);
  const friendlyUrl = buildAbsoluteUrl(getGameFriendlyPath(game));
  const platforms = getGamePlatforms(game);
  const imageUrl = resolveShareImageUrl(game.image);
  const imageAlt = getGameImageAlt(game);

  const hasBrowser = Boolean(game.iframeUrl);
  const hasAndroid = Boolean(game.playStoreUrl);
  const hasIos = Boolean(game.appStoreUrl);

  const seoTitle = truncateSeoText(
    hasBrowser
      ? `Jogue ${titleText} Grátis Online | ${SITE_NAME}`
      : `${titleText} (${categoryText}) — Baixar Grátis | ${SITE_NAME}`,
    64
  );

  const rawDescription = String(game.description || '').trim();
  const baseSnippet = rawDescription
    ? rawDescription
    : hasBrowser
      ? `Jogue ${titleText} grátis direto no navegador sem baixar na categoria ${categoryText}. Diversão rápida no celular e no computador pelo ${SITE_NAME}.`
      : `Conheça ${titleText}, jogo gratuito da categoria ${categoryText} disponível para celular. Descubra mais jogos grátis no ${SITE_NAME}.`;

  const descriptionSuffix =
    rawDescription && !rawDescription.toLowerCase().includes('cobra games')
      ? hasBrowser
        ? ` Jogue grátis no navegador pelo ${SITE_NAME}.`
        : ` Disponível no ${SITE_NAME}.`
      : '';

  const seoDescription = truncateSeoText(`${baseSnippet}${descriptionSuffix}`, 158);

  const keywordSet = new Set<string>([
    titleText,
    `jogar ${titleText} grátis`,
    `jogos de ${categoryText.toLowerCase()}`,
    'jogos online grátis',
    'jogos gratuitos para jogar',
    SITE_NAME,
  ]);
  if (hasBrowser) {
    keywordSet.add('jogos para navegador');
    keywordSet.add('jogos online sem baixar');
  }
  if (hasAndroid) {
    keywordSet.add('jogos para Android');
    keywordSet.add('baixar jogos grátis');
  }
  if (hasIos) {
    keywordSet.add('jogos para celular');
  }

  const keywords = Array.from(keywordSet);

  const operatingSystems: string[] = [];
  if (hasBrowser) operatingSystems.push('Web Browser');
  if (hasAndroid) operatingSystems.push('Android');
  if (hasIos) operatingSystems.push('iOS');
  if (operatingSystems.length === 0) operatingSystems.push('Web Browser', 'Android', 'iOS');

  const gamePlatformsSchema: string[] = [];
  if (hasBrowser) gamePlatformsSchema.push('Web browser');
  if (hasAndroid) gamePlatformsSchema.push('Android');
  if (hasIos) gamePlatformsSchema.push('iOS');

  const videoGameNode: Record<string, any> = {
    '@type': 'VideoGame',
    '@id': `${canonicalUrl}#videogame`,
    name: titleText,
    url: canonicalUrl,
    description: rawDescription || seoDescription,
    genre: [categoryText],
    inLanguage: SITE_LANGUAGE,
    image: imageUrl,
    playMode: 'SinglePlayer',
    gamePlatform: gamePlatformsSchema.length > 0 ? gamePlatformsSchema : ['Web browser'],
    applicationCategory: 'Game',
    operatingSystem: operatingSystems.join(', '),
    publisher: { '@id': `${siteUrl}/#organization` },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'BRL',
      availability: game.isUnderMaintenance
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      url: canonicalUrl,
    },
  };

  if (game.version) {
    videoGameNode.softwareVersion = game.version;
  }

  const graph: Array<Record<string, any>> = [
    buildOrganizationSchema(),
    buildWebSiteSchema(),
    buildWebPageSchema({
      path: canonicalPath,
      name: seoTitle,
      description: seoDescription,
    }),
    buildBreadcrumbSchema([
      { name: 'Início', path: '/' },
      { name: 'Categorias', path: '/categorias' },
      { name: categoryText, path: `/categoria/${categorySlug}` },
      { name: titleText, path: canonicalPath },
    ]),
    videoGameNode,
  ];

  // Add SoftwareApplication schema when the game runs as web app or links to mobile app stores
  if (hasBrowser || hasAndroid || hasIos) {
    const softwareAppNode: Record<string, any> = {
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#app`,
      name: titleText,
      url: canonicalUrl,
      applicationCategory: 'GameApplication',
      operatingSystem: operatingSystems.join(', '),
      inLanguage: SITE_LANGUAGE,
      image: imageUrl,
      description: rawDescription || seoDescription,
      publisher: { '@id': `${siteUrl}/#organization` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'BRL',
      },
    };
    if (game.playStoreUrl) {
      softwareAppNode.downloadUrl = game.playStoreUrl;
    } else if (game.appStoreUrl) {
      softwareAppNode.downloadUrl = game.appStoreUrl;
    }
    if (game.version) {
      softwareAppNode.softwareVersion = game.version;
    }
    graph.push(softwareAppNode);
  }

  return {
    title: seoTitle,
    description: seoDescription,
    canonicalPath,
    canonicalUrl,
    friendlySlug,
    friendlyUrl,
    keywords,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    image: imageUrl,
    imageAlt,
    platforms,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
  };
}
