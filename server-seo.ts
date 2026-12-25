export interface ServerSeoGame {
  id: string;
  title: string;
  stats?: string;
  description?: string;
  category?: string;
  image?: string;
  icon?: string;
  isFeatured?: boolean;
  playStoreUrl?: string;
  appStoreUrl?: string;
  iframeUrl?: string;
  version?: string;
  active?: boolean;
}

export interface ServerRouteSeo {
  status: number;
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  imageUrl: string;
  imageAlt: string;
  jsonLd?: Record<string, unknown>;
}

const DEFAULT_SITE_URL = 'https://www.cobragamesjr.com.br';
const SITE_NAME = 'Cobra Games Jr';
const SUPPORT_EMAIL = 'suportecobragamesjr@gmail.com';
const DEFAULT_OG_IMAGE_PATH = '/og-image.jpg';
const DEFAULT_LOGO_PATH = '/favicon-512.png';

export const BUILTIN_FALLBACK_GAMES: ServerSeoGame[] = [
  {
    id: 'cobra-pro-max',
    title: 'Cobra Pro Max — Cobra Faminta',
    stats: 'Mais de 500 milhões de downloads',
    category: 'Ação',
    isFeatured: true,
    image: '/assets/aistudio/icone_d2367d66.webp',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.aistudio.cobrapromax.game',
    iframeUrl: '/cobra-pro-max.html',
    active: true,
  },
  {
    id: 'cobra-racing-3d',
    title: 'Cobra Racing 3D — Pistas e Velocidade',
    stats: 'Mais de 100 milhões de downloads',
    category: 'Corrida',
    isFeatured: true,
    image: '/assets/aistudio/Cole__o_Ferrari_em_Render_3D_bf4a6098.png',
    iframeUrl: '/cobraracing3d/index.html',
    active: true,
  },
  {
    id: 'turbo-rush',
    title: 'Turbo Rush 3D — Supercars',
    stats: 'Mais de 50 milhões de downloads',
    category: 'Corrida',
    isFeatured: true,
    image: '/assets/aistudio/Turbo_Rush__Corrida_Urbana_ao_Entardecer_8d1f0ea0.png',
    iframeUrl: '/turbo-rush.html',
    active: true,
  },
  {
    id: 'kled-3d',
    title: 'Kled 3D — Cavaleiro da Batalha',
    stats: 'Mais de 30 milhões de downloads',
    category: 'Aventura',
    isFeatured: false,
    image: '/assets/aistudio/screenshot_1_3c8659f5.png',
    iframeUrl: '/kled-3d.html',
    active: true,
  },
  {
    id: 'neon-drift',
    title: 'Neon Drift — Cyber Arcade Retro',
    stats: 'Mais de 25 milhões de downloads',
    category: 'Arcade',
    isFeatured: false,
    image: '/assets/aistudio/Controle_Gamer_Azul_Neon_3D_83c94359.png',
    iframeUrl: '/neon-drift.html',
    active: true,
  },
];

interface CategoryMeta {
  slug: string;
  name: string;
  title: string;
  description: string;
  keywords: string;
}

const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'acao',
    name: 'Ação',
    title: 'Jogos de Ação Online Grátis | Cobra Games Jr',
    description:
      'Jogue jogos de ação online grátis direto no navegador sem baixar ou no celular. Partidas rápidas, reflexos ágeis e desafios gratuitos no Cobra Games Jr.',
    keywords: 'jogos de ação, jogos online grátis, jogos para navegador, jogos online sem baixar, Cobra Games Jr',
  },
  {
    slug: 'corrida',
    name: 'Corrida',
    title: 'Jogos de Corrida Online Grátis em 3D e Web | Cobra Games Jr',
    description:
      'Acelere em jogos de corrida grátis no navegador e para Android. Pistas em 3D, drift, velocidade e partidas instantâneas sem baixar no Cobra Games Jr.',
    keywords: 'jogos de corrida, jogos de corrida 3D, jogos online grátis, jogos para navegador, Cobra Games Jr',
  },
  {
    slug: 'aventura',
    name: 'Aventura',
    title: 'Jogos de Aventura Grátis Online e Android | Cobra Games Jr',
    description:
      'Descubra jogos de aventura gratuitos para jogar online sem baixar ou no Android. Explore fases, desafios criativos e mundos divertidos no Cobra Games Jr.',
    keywords: 'jogos de aventura, jogos gratuitos para jogar, jogos online sem baixar, jogos para Android, Cobra Games Jr',
  },
  {
    slug: 'arcade',
    name: 'Arcade',
    title: 'Jogos Arcade Online Grátis Sem Baixar | Cobra Games Jr',
    description:
      'Divirta-se com jogos arcade gratuitos para navegador e celular. Pontuação máxima, reflexos rápidos e diversão imediata sem instalação no Cobra Games Jr.',
    keywords: 'jogos arcade, jogos online sem baixar, jogos online grátis, jogos para navegador, Cobra Games Jr',
  },
  {
    slug: 'casual',
    name: 'Casual',
    title: 'Jogos Casuais Grátis para Navegador e Celular | Cobra Games Jr',
    description:
      'Jogue jogos casuais grátis a qualquer hora no navegador ou celular. Partidas curtas, leves e gratuitas para toda a família no Cobra Games Jr.',
    keywords: 'jogos casuais, jogos gratuitos para jogar, jogos para celular, jogos para Android, Cobra Games Jr',
  },
  {
    slug: '3d',
    name: '3D',
    title: 'Jogos 3D Online Grátis no Navegador | Cobra Games Jr',
    description:
      'Experimente jogos 3D leves e gratuitos diretamente no navegador com suporte a tela cheia e otimização para celular e PC no Cobra Games Jr.',
    keywords: 'jogos 3D online, jogos para navegador, jogos online grátis, jogos online sem baixar, Cobra Games Jr',
  },
];

interface GuideMeta {
  slug: string;
  title: string;
  headline: string;
  description: string;
  keywords: string;
  publishedAt: string;
  updatedAt: string;
}

const GUIDES: GuideMeta[] = [
  {
    slug: 'como-jogar-jogos-online-gratis-no-navegador-sem-baixar',
    title: 'Jogos Online Sem Baixar: Guia Completo no Navegador | Cobra Games Jr',
    headline: 'Como jogar jogos online grátis no navegador sem baixar nada',
    description:
      'Aprenda como jogar jogos online grátis direto no navegador sem baixar nada no celular ou PC, com dicas de tela cheia, desempenho e segurança.',
    keywords: 'jogos online sem baixar, jogos para navegador, jogos online grátis, Cobra Games Jr',
    publishedAt: '2026-12-20',
    updatedAt: '2026-12-24',
  },
  {
    slug: 'dicas-jogos-de-corrida-3d-desempenho-e-controle',
    title: 'Dicas para Jogos de Corrida 3D Online Grátis | Cobra Games Jr',
    headline: 'Dicas para dominar jogos de corrida 3D no navegador e no celular',
    description:
      'Melhore seu controle em curvas, largadas e tempo de volta em jogos de corrida 3D online grátis no navegador e Android com estratégias práticas.',
    keywords: 'jogos de corrida, jogos de corrida 3D, dicas de corrida online, Cobra Games Jr',
    publishedAt: '2026-12-21',
    updatedAt: '2026-12-24',
  },
  {
    slug: 'melhores-jogos-casuais-e-arcade-para-android-e-web',
    title: 'Jogos Grátis para Android e Navegador: Guia Casual e Arcade | Cobra Games Jr',
    headline: 'Como escolher jogos gratuitos casuais e arcade para Android e navegador',
    description:
      'Guia prático para encontrar jogos gratuitos leves para Android e navegador: critérios de jogabilidade, segurança, desempenho e diversão imediata.',
    keywords: 'jogos para Android, baixar jogos grátis, jogos gratuitos para jogar, Cobra Games Jr',
    publishedAt: '2026-12-22',
    updatedAt: '2026-12-24',
  },
  {
    slug: 'como-ativar-tela-cheia-e-otimizar-jogos-html5-no-celular',
    title: 'Tela Cheia e Desempenho em Jogos Online no Celular | Cobra Games Jr',
    headline: 'Como jogar em tela cheia e melhorar o desempenho dos jogos no celular',
    description:
      'Veja como usar tela cheia, ajustar a proporção da tela e melhorar o FPS de jogos online grátis no celular Android e iOS no Cobra Games Jr.',
    keywords: 'jogos para celular, jogos para navegador, jogos online grátis, Cobra Games Jr',
    publishedAt: '2026-12-23',
    updatedAt: '2026-12-24',
  },
];

interface StaticPageSeo {
  canonicalPath: string;
  aliases?: string[];
  title: string;
  description: string;
  keywords?: string;
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  pageType?: 'WebPage' | 'CollectionPage' | 'ContactPage';
}

const STATIC_PUBLIC_PAGES: StaticPageSeo[] = [
  {
    canonicalPath: '/',
    title: 'Cobra Games Jr — Jogos Online Grátis para Navegador e Celular',
    description:
      'Jogue jogos online grátis direto no navegador sem baixar ou encontre downloads oficiais para Android no Cobra Games Jr. Ação, corrida, aventura, lançamentos e jogos novos.',
    keywords:
      'Cobra Games Jr, jogos online grátis, jogos gratuitos para jogar, jogos para navegador, jogos online sem baixar, baixar jogos grátis, jogos para Android, jogos de aventura, jogos de corrida, jogos de ação, jogos novos, lançamentos de jogos',
    priority: '1.0',
    changefreq: 'daily',
    pageType: 'WebPage',
  },
  {
    canonicalPath: '/lancamentos',
    title: 'Lançamentos de Jogos Online Grátis e Android | Cobra Games Jr',
    description:
      'Confira os lançamentos de jogos do Cobra Games Jr. Descubra jogos novos para jogar online sem baixar no navegador ou baixar gratuitamente no Android.',
    keywords: 'lançamentos de jogos, jogos novos, jogos online grátis, jogos para navegador, Cobra Games Jr',
    priority: '0.9',
    changefreq: 'daily',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/novidades',
    title: 'Jogos Novos e Novidades do Catálogo | Cobra Games Jr',
    description:
      'Acompanhe as novidades e jogos novos adicionados ao Cobra Games Jr. Jogue online grátis no navegador sem instalar ou acesse downloads oficiais.',
    keywords: 'jogos novos, lançamentos de jogos, jogos online sem baixar, Cobra Games Jr',
    priority: '0.9',
    changefreq: 'daily',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/populares',
    title: 'Jogos Mais Populares Online Grátis | Cobra Games Jr',
    description:
      'Veja os jogos mais populares do Cobra Games Jr para jogar grátis no navegador e no celular. Ação, corrida, aventura e arcade em destaque.',
    keywords: 'jogos mais populares, jogos online grátis, jogos gratuitos para jogar, Cobra Games Jr',
    priority: '0.9',
    changefreq: 'daily',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/recomendados',
    title: 'Jogos Recomendados Grátis para Navegador e Android | Cobra Games Jr',
    description:
      'Seleção especial de jogos recomendados pelo Cobra Games Jr. Partidas gratuitas sem baixar no navegador e aplicativos oficiais para celular.',
    keywords: 'jogos recomendados, jogos gratuitos para jogar, jogos online sem baixar, Cobra Games Jr',
    priority: '0.85',
    changefreq: 'weekly',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/categorias',
    title: 'Categorias de Jogos Online Grátis | Cobra Games Jr',
    description:
      'Navegue por todas as categorias de jogos online grátis do Cobra Games Jr: ação, corrida, aventura, arcade, casual e 3D para navegador e Android.',
    keywords: 'categorias de jogos, jogos de ação, jogos de corrida, jogos de aventura, Cobra Games Jr',
    priority: '0.85',
    changefreq: 'weekly',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/guias',
    title: 'Guias, Dicas e Artigos de Jogos Online Grátis | Cobra Games Jr',
    description:
      'Leia guias originais e dicas práticas sobre jogos online sem baixar, desempenho em jogos 3D, tela cheia no celular e jogos grátis para Android.',
    keywords: 'guias de jogos, dicas de jogos online, jogos para navegador, jogos para Android, Cobra Games Jr',
    priority: '0.8',
    changefreq: 'weekly',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/ajuda',
    title: 'Central de Ajuda e Suporte — Cobra Games Jr',
    description:
      'Tire suas dúvidas sobre jogos online grátis, carregamento no navegador, tela cheia, downloads para Android, privacidade e suporte oficial no Cobra Games Jr.',
    keywords: 'ajuda Cobra Games Jr, suporte jogos online, FAQ Cobra Games Jr',
    priority: '0.65',
    changefreq: 'monthly',
    pageType: 'WebPage',
  },
  {
    canonicalPath: '/contato',
    title: 'Contato e Suporte Oficial — Cobra Games Jr',
    description:
      'Fale com a equipe do Cobra Games Jr para relatar problemas em jogos online, enviar sugestões, dúvidas técnicas ou solicitações de privacidade.',
    keywords: 'contato Cobra Games Jr, suporte Cobra Games Jr',
    priority: '0.65',
    changefreq: 'monthly',
    pageType: 'ContactPage',
  },
  {
    canonicalPath: '/central-juridica',
    aliases: ['/legal', '/privacidade'],
    title: 'Central Jurídica e de Privacidade (LGPD) | Cobra Games Jr',
    description:
      'Consulte a Política de Privacidade, Termos de Uso, Política de Cookies, canal LGPD e documentos oficiais do portal Cobra Games Jr.',
    priority: '0.5',
    changefreq: 'monthly',
    pageType: 'CollectionPage',
  },
  {
    canonicalPath: '/politica-de-privacidade',
    aliases: ['/politica-privacidade', '/privacidade-portal'],
    title: 'Política de Privacidade | Cobra Games Jr',
    description:
      'Política de Privacidade oficial do portal Cobra Games Jr em conformidade com a LGPD (Lei nº 13.709/2018) e o Marco Civil da Internet.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/termos-de-uso',
    aliases: ['/termos', '/termos-de-servico'],
    title: 'Termos de Uso e Serviço | Cobra Games Jr',
    description:
      'Termos de Uso e Termos de Serviço oficiais do portal Cobra Games Jr para acesso gratuito a jogos no navegador e aplicativos móveis.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-cookies',
    aliases: ['/cookies', '/politica-cookies'],
    title: 'Política de Cookies | Cobra Games Jr',
    description:
      'Entenda como o Cobra Games Jr utiliza cookies essenciais, armazenamento local, analytics e consentimento LGPD.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-protecao-de-dados',
    aliases: ['/protecao-de-dados', '/lgpd'],
    title: 'Política de Proteção de Dados (LGPD) | Cobra Games Jr',
    description: 'Diretrizes de governança, proteção de dados pessoais e atendimento aos direitos do titular no Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-seguranca',
    aliases: ['/seguranca'],
    title: 'Política de Segurança da Informação | Cobra Games Jr',
    description: 'Medidas técnicas e administrativas adotadas pelo Cobra Games Jr para proteger o portal e seus visitantes.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-compartilhamento-de-dados',
    aliases: ['/compartilhamento-de-dados'],
    title: 'Política de Compartilhamento de Dados | Cobra Games Jr',
    description: 'Transparência sobre provedores técnicos e compartilhamento de dados no portal Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-exclusao-de-dados',
    aliases: ['/exclusao-de-dados'],
    title: 'Política de Exclusão de Dados | Cobra Games Jr',
    description: 'Saiba como solicitar a exclusão de dados enviados ao portal Cobra Games Jr em conformidade com a LGPD.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/direitos-autorais',
    aliases: ['/politica-de-direitos-autorais', '/dmca', '/propriedade-intelectual'],
    title: 'Direitos Autorais e Propriedade Intelectual | Cobra Games Jr',
    description: 'Política de direitos autorais, marcas e procedimento de notificação no Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/regras-dos-jogos',
    aliases: ['/regras-jogos', '/conduta'],
    title: 'Regras dos Jogos e Conduta | Cobra Games Jr',
    description: 'Regras de uso justo, integridade e convivência para jogar no Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/regras-de-contas',
    aliases: ['/contas'],
    title: 'Regras de Contas e Acesso | Cobra Games Jr',
    description: 'Informações sobre acesso livre sem cadastro no portal web e regras de contas nos aplicativos do Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-de-anuncios',
    aliases: ['/anuncios', '/publicidade'],
    title: 'Política de Anúncios e Publicidade | Cobra Games Jr',
    description: 'Informações sobre publicidade via Google AdSense e controle de consentimento no Cobra Games Jr.',
    priority: '0.35',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/politica-privacidade-sub-surf',
    aliases: ['/subsurf/politica-de-privacidade', '/sub-surf/politica-privacidade', '/privacy-policy'],
    title: 'Política de Privacidade — Sub Surf | Cobra Games Jr',
    description: 'Política de Privacidade oficial do aplicativo Sub Surf – Cobra Games Jr (com.cobragamesjr.subsurf).',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/excluir-conta',
    aliases: ['/subsurf/excluir-conta', '/sub-surf/excluir-conta', '/delete-account'],
    title: 'Exclusão de Conta e Dados — Sub Surf | Cobra Games Jr',
    description: 'Solicite a exclusão da sua conta e dados pessoais no aplicativo Sub Surf – Cobra Games Jr.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    canonicalPath: '/privacidade-raposa-lunar',
    title: 'Política de Privacidade | Raposa Lunar – Cobra Games JR',
    description:
      'Política de Privacidade oficial do jogo Android Raposa Lunar, da Cobra Games JR. Apresenta as práticas de privacidade e proteção de dados do aplicativo.',
    keywords:
      'Política de Privacidade Raposa Lunar, Raposa Lunar Cobra Games JR, privacidade Raposa Lunar, proteção de dados Raposa Lunar, LGPD',
    priority: '0.5',
    changefreq: 'monthly',
    pageType: 'WebPage',
  },
  {
    canonicalPath: '/termos-de-servico-raposa-lunar',
    title: 'Termos de Serviço — Raposa Lunar | Cobra Games JR',
    description:
      'Termos de Serviço oficiais do aplicativo Android Raposa Lunar, da Cobra Games JR. Conheça as regras de uso, licença, propriedade intelectual, compras via Google Play e direitos do jogador.',
    keywords:
      'Termos de Serviço Raposa Lunar, Termos de Uso Raposa Lunar, Raposa Lunar Cobra Games JR, Raposa Lunar Android, Google Play',
    priority: '0.5',
    changefreq: 'monthly',
    pageType: 'WebPage',
  },
  {
    canonicalPath: '/excluir-conta-raposa-lunar',
    aliases: ['/raposa-lunar/excluir-conta', '/raposa-lunar/delete-account', '/raposa-lunar-excluir-conta'],
    title: 'Exclusão de Conta e Dados — Raposa Lunar | Cobra Games JR',
    description:
      'Página pública e permanente da Cobra Games JR para solicitação de exclusão de conta e dados pessoais do aplicativo Android Raposa Lunar, em conformidade com a LGPD e o Google Play.',
    keywords:
      'Exclusão de conta Raposa Lunar, deletar dados Raposa Lunar, Cobra Games JR excluir conta Android, com.cobragamesjr.raposalunar, LGPD Google Play',
    priority: '0.6',
    changefreq: 'monthly',
    pageType: 'WebPage',
  },
];

export function getServerSiteUrl(): string {
  const configured = (process.env.SITE_URL || process.env.VITE_SITE_URL || '').trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return DEFAULT_SITE_URL;
}

function buildAbsoluteUrl(pathname: string): string {
  const base = getServerSiteUrl();
  if (!pathname || pathname === '/') return `${base}/`;
  if (/^https?:\/\//i.test(pathname)) return pathname;
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${normalized}`;
}

function resolveShareImageUrl(rawImage?: string): string {
  const trimmed = (rawImage || '').trim();
  if (!trimmed || trimmed.startsWith('data:')) {
    return buildAbsoluteUrl(DEFAULT_OG_IMAGE_PATH);
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return buildAbsoluteUrl(trimmed);
}

function slugifyText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function truncateSeoText(text: string, maxLength = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildOrganizationNode() {
  const siteUrl = buildAbsoluteUrl('/');
  return {
    '@type': 'Organization',
    '@id': `${siteUrl}#organization`,
    name: SITE_NAME,
    alternateName: 'COBRA GAMES JR',
    url: siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: buildAbsoluteUrl(DEFAULT_LOGO_PATH),
      width: 512,
      height: 512,
    },
    image: buildAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
    email: SUPPORT_EMAIL,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SUPPORT_EMAIL,
      availableLanguage: ['Portuguese'],
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'BR',
    },
  };
}

function buildWebSiteNode() {
  const siteUrl = buildAbsoluteUrl('/');
  return {
    '@type': 'WebSite',
    '@id': `${siteUrl}#website`,
    name: SITE_NAME,
    alternateName: 'COBRA GAMES JR — Jogos Online Grátis',
    url: siteUrl,
    inLanguage: 'pt-BR',
    publisher: { '@id': `${siteUrl}#organization` },
    image: buildAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
    description:
      'Descubra, jogue online sem baixar e baixe jogos grátis para navegador e Android no Cobra Games Jr.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}?q={search_term_string}#jogos`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

function buildBreadcrumbNode(items: Array<{ name: string; path: string }>) {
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

function buildGameRouteSeo(game: ServerSeoGame): ServerRouteSeo {
  const canonicalPath = `/game/${encodeURIComponent(game.id)}`;
  const canonicalUrl = buildAbsoluteUrl(canonicalPath);
  const category = (game.category || 'Ação').trim();
  const categorySlug = slugifyText(category) || 'geral';
  const hasWeb = Boolean(game.iframeUrl?.trim());
  const hasAndroid = Boolean(game.playStoreUrl?.trim());
  const hasIos = Boolean(game.appStoreUrl?.trim());

  const title = hasWeb
    ? `${game.title} — Jogue Online Grátis Sem Baixar | ${SITE_NAME}`
    : `${game.title} — Baixar Jogo Grátis de ${category} | ${SITE_NAME}`;

  const fallbackDesc = hasWeb
    ? `Jogue ${game.title} online grátis direto no navegador sem baixar no ${SITE_NAME}. Jogo de ${category.toLowerCase()} compatível com celular e computador${hasAndroid ? ' e disponível também para Android' : ''}.`
    : `Descubra ${game.title} (${category}) no ${SITE_NAME}. Confira detalhes, plataformas disponíveis e links oficiais gratuitos.`;

  const description = truncateSeoText(
    game.description && game.description.trim().length >= 30
      ? `${game.description.trim()} Jogue grátis no ${SITE_NAME}.`
      : fallbackDesc,
    158
  );

  const imageUrl = resolveShareImageUrl(game.image || game.icon);
  const imageAlt = `Capa do jogo ${game.title} (${category}) no ${SITE_NAME}`;

  const platforms: string[] = [];
  if (hasWeb) platforms.push('Navegador Web (PC e Celular)');
  if (hasAndroid) platforms.push('Android (Google Play)');
  if (hasIos) platforms.push('iOS (App Store)');
  if (platforms.length === 0) platforms.push('Navegador Web');

  const operatingSystems: string[] = [];
  if (hasWeb) operatingSystems.push('Web Browser');
  if (hasAndroid) operatingSystems.push('Android');
  if (hasIos) operatingSystems.push('iOS');
  if (operatingSystems.length === 0) operatingSystems.push('Web Browser');

  const videoGameNode: Record<string, unknown> = {
    '@type': 'VideoGame',
    '@id': `${canonicalUrl}#videogame`,
    name: game.title,
    url: canonicalUrl,
    image: imageUrl,
    description,
    genre: category,
    inLanguage: 'pt-BR',
    gamePlatform: platforms,
    operatingSystem: operatingSystems.join(', '),
    applicationCategory: 'GameApplication',
    playMode: 'SinglePlayer',
    isAccessibleForFree: true,
    publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
  };
  if (game.version) {
    videoGameNode.softwareVersion = game.version;
  }

  const graph: Array<Record<string, unknown>> = [
    buildOrganizationNode(),
    buildWebSiteNode(),
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': `${buildAbsoluteUrl('/')}#website` },
      primaryImageOfPage: { '@type': 'ImageObject', url: imageUrl },
    },
    buildBreadcrumbNode([
      { name: 'Início', path: '/' },
      { name: category, path: `/categoria/${categorySlug}` },
      { name: game.title, path: canonicalPath },
    ]),
    videoGameNode,
  ];

  if (hasWeb || hasAndroid || hasIos) {
    const appNode: Record<string, unknown> = {
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#software`,
      name: game.title,
      url: canonicalUrl,
      image: imageUrl,
      description,
      applicationCategory: 'GameApplication',
      operatingSystem: operatingSystems.join(', '),
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
    };
    if (game.playStoreUrl?.trim()) {
      appNode.downloadUrl = game.playStoreUrl.trim();
    } else if (game.appStoreUrl?.trim()) {
      appNode.downloadUrl = game.appStoreUrl.trim();
    }
    if (game.version) {
      appNode.softwareVersion = game.version;
    }
    graph.push(appNode);
  }

  return {
    status: 200,
    title,
    description,
    keywords: [
      game.title,
      `jogar ${game.title}`,
      `jogos de ${category.toLowerCase()}`,
      hasWeb ? 'jogos online sem baixar' : 'baixar jogos grátis',
      hasAndroid ? 'jogos para Android' : 'jogos para navegador',
      'jogos online grátis',
      SITE_NAME,
    ].join(', '),
    canonicalUrl,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    imageUrl,
    imageAlt,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
  };
}

export function mergeGamesForSeo(liveGames: ServerSeoGame[] | null | undefined): ServerSeoGame[] {
  const byId = new Map<string, ServerSeoGame>();
  if (Array.isArray(liveGames)) {
    for (const g of liveGames) {
      if (g && g.id && g.active !== false) {
        byId.set(g.id, g);
      }
    }
  }
  for (const fallback of BUILTIN_FALLBACK_GAMES) {
    if (!byId.has(fallback.id)) {
      byId.set(fallback.id, fallback);
    }
  }
  return Array.from(byId.values());
}

export function buildServerRobotsTxt(): string {
  const sitemapUrl = buildAbsoluteUrl('/sitemap.xml');
  return [
    '# Cobra Games Jr — Robots.txt',
    '# Compatível com Googlebot, Bingbot e crawlers de redes sociais',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: WhatsApp',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: facebookexternalhit',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: Facebot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: TelegramBot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: Twitterbot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    'User-agent: Discordbot',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${sitemapUrl}`,
    '',
  ].join('\n');
}

export function buildServerSitemapXml(liveGames: ServerSeoGame[] | null | undefined): string {
  const today = new Date().toISOString().slice(0, 10);
  const games = mergeGamesForSeo(liveGames);
  const seen = new Set<string>();
  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [];

  const pushEntry = (pathname: string, changefreq: string, priority: string, lastmod = today) => {
    const loc = buildAbsoluteUrl(pathname);
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({ loc, lastmod, changefreq, priority });
  };

  for (const page of STATIC_PUBLIC_PAGES) {
    pushEntry(page.canonicalPath, page.changefreq, page.priority);
  }

  for (const cat of CATEGORIES) {
    pushEntry(`/categoria/${cat.slug}`, 'weekly', '0.8');
  }

  for (const guide of GUIDES) {
    pushEntry(`/guias/${guide.slug}`, 'monthly', '0.75', guide.updatedAt || today);
  }

  for (const game of games) {
    if (!game.id || game.active === false) continue;
    pushEntry(`/game/${encodeURIComponent(game.id)}`, 'weekly', game.isFeatured ? '0.9' : '0.85');
  }

  const urlsXml = entries
    .map(
      (entry) =>
        `  <url>\n` +
        `    <loc>${escapeXml(entry.loc)}</loc>\n` +
        `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n` +
        `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>\n` +
        `    <priority>${escapeXml(entry.priority)}</priority>\n` +
        `  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

export function resolveServerRouteSeo(
  rawPath: string,
  liveGames: ServerSeoGame[] | null | undefined,
  catalogLoaded: boolean
): ServerRouteSeo {
  const cleanPath = (rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const normalizedLower = cleanPath.toLowerCase();
  const defaultImage = buildAbsoluteUrl(DEFAULT_OG_IMAGE_PATH);

  // Admin routes: strictly noindex
  if (normalizedLower === '/admin' || normalizedLower.startsWith('/admin/')) {
    return {
      status: 200,
      title: `Área Administrativa | ${SITE_NAME}`,
      description: 'Painel administrativo privado do Cobra Games Jr.',
      canonicalUrl: buildAbsoluteUrl(cleanPath),
      robots: 'noindex, nofollow, noarchive',
      ogType: 'website',
      imageUrl: defaultImage,
      imageAlt: `${SITE_NAME} — Área Administrativa`,
    };
  }

  // Exact static public routes & aliases
  for (const page of STATIC_PUBLIC_PAGES) {
    if (
      normalizedLower === page.canonicalPath.toLowerCase() ||
      (page.aliases && page.aliases.some((alias) => alias.toLowerCase() === normalizedLower))
    ) {
      const canonicalUrl = buildAbsoluteUrl(page.canonicalPath);
      const graph: Array<Record<string, unknown>> = [
        buildOrganizationNode(),
        buildWebSiteNode(),
        {
          '@type': page.pageType || 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: page.title,
          description: page.description,
          inLanguage: 'pt-BR',
          isPartOf: { '@id': `${buildAbsoluteUrl('/')}#website` },
        },
      ];
      if (page.canonicalPath !== '/') {
        graph.push(
          buildBreadcrumbNode([
            { name: 'Início', path: '/' },
            { name: page.title.split('|')[0].trim(), path: page.canonicalPath },
          ])
        );
      }

      return {
        status: 200,
        title: page.title,
        description: page.description,
        keywords: page.keywords,
        canonicalUrl,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogType: 'website',
        imageUrl: defaultImage,
        imageAlt: `${SITE_NAME} — Portal de Jogos Online Grátis`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': graph,
        },
      };
    }
  }

  // Category detail route: /categoria/:slug
  const categoryMatch = cleanPath.match(/^\/categoria\/([^/]+)$/i);
  if (categoryMatch) {
    const slug = slugifyText(decodeURIComponent(categoryMatch[1]));
    const cat = CATEGORIES.find((c) => c.slug === slug);
    const displayName = cat
      ? cat.name
      : decodeURIComponent(categoryMatch[1])
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
    const canonicalPath = `/categoria/${cat ? cat.slug : slug}`;
    const canonicalUrl = buildAbsoluteUrl(canonicalPath);
    const title = cat ? cat.title : `Jogos de ${displayName} Online Grátis | ${SITE_NAME}`;
    const description = cat
      ? cat.description
      : `Descubra jogos de ${displayName.toLowerCase()} online grátis para jogar no navegador sem baixar ou no celular no ${SITE_NAME}.`;

    return {
      status: 200,
      title,
      description,
      keywords: cat?.keywords || `jogos de ${displayName.toLowerCase()}, jogos online grátis, ${SITE_NAME}`,
      canonicalUrl,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      imageUrl: defaultImage,
      imageAlt: `${title}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrganizationNode(),
          buildWebSiteNode(),
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: title,
            description,
            inLanguage: 'pt-BR',
            isPartOf: { '@id': `${buildAbsoluteUrl('/')}#website` },
          },
          buildBreadcrumbNode([
            { name: 'Início', path: '/' },
            { name: 'Categorias', path: '/categorias' },
            { name: displayName, path: canonicalPath },
          ]),
        ],
      },
    };
  }

  // Editorial guide detail route: /guias/:slug
  const guideMatch = cleanPath.match(/^\/guias\/([^/]+)$/i);
  if (guideMatch) {
    const slug = decodeURIComponent(guideMatch[1]).toLowerCase();
    const guide = GUIDES.find((g) => g.slug === slug);
    if (guide) {
      const canonicalPath = `/guias/${guide.slug}`;
      const canonicalUrl = buildAbsoluteUrl(canonicalPath);
      return {
        status: 200,
        title: guide.title,
        description: guide.description,
        keywords: guide.keywords,
        canonicalUrl,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogType: 'article',
        imageUrl: defaultImage,
        imageAlt: guide.headline,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationNode(),
            buildWebSiteNode(),
            {
              '@type': 'Article',
              '@id': `${canonicalUrl}#article`,
              headline: guide.headline,
              description: guide.description,
              url: canonicalUrl,
              image: defaultImage,
              datePublished: guide.publishedAt,
              dateModified: guide.updatedAt,
              inLanguage: 'pt-BR',
              author: { '@id': `${buildAbsoluteUrl('/')}#organization` },
              publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
              mainEntityOfPage: canonicalUrl,
            },
            buildBreadcrumbNode([
              { name: 'Início', path: '/' },
              { name: 'Guias', path: '/guias' },
              { name: guide.headline, path: canonicalPath },
            ]),
          ],
        },
      };
    }
  }

  // Individual game route: /game/:id or /jogo/:slug
  const gameMatch = cleanPath.match(/^\/(?:game|jogo)\/([^/]+)$/i);
  if (gameMatch) {
    const identifier = decodeURIComponent(gameMatch[1]).trim();
    const normalizedSlug = slugifyText(identifier);
    const games = mergeGamesForSeo(liveGames);
    const found = games.find(
      (g) => g.id === identifier || slugifyText(g.id) === normalizedSlug || slugifyText(g.title) === normalizedSlug
    );

    if (found) {
      return buildGameRouteSeo(found);
    }

    if (!catalogLoaded) {
      // Catalog is not available server-side (e.g. local dev without Admin credentials):
      // return 200 so the client SPA can fetch the game directly from Firestore.
      const canonicalUrl = buildAbsoluteUrl(`/game/${encodeURIComponent(identifier)}`);
      return {
        status: 200,
        title: `Jogar Online Grátis | ${SITE_NAME}`,
        description: `Jogue online grátis direto no navegador sem baixar no ${SITE_NAME}.`,
        canonicalUrl,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogType: 'website',
        imageUrl: defaultImage,
        imageAlt: `${SITE_NAME} — Jogo Online Grátis`,
      };
    }
  }

  // True 404 for unknown routes (prevents Soft 404)
  return {
    status: 404,
    title: `Página Não Encontrada (404) | ${SITE_NAME}`,
    description: `A página que você procurou não foi encontrada no ${SITE_NAME}. Explore nosso catálogo de jogos online grátis para navegador e Android.`,
    canonicalUrl: buildAbsoluteUrl('/'),
    robots: 'noindex, follow',
    ogType: 'website',
    imageUrl: defaultImage,
    imageAlt: `${SITE_NAME} — Página não encontrada`,
  };
}

function replaceOrInsertMeta(
  html: string,
  attr: 'name' | 'property',
  key: string,
  content: string
): string {
  const escaped = escapeHtmlAttr(content);
  const tag = `<meta ${attr}="${key}" content="${escaped}" />`;
  const regex = new RegExp(`<meta\\s+[^>]*${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceOrInsertLink(html: string, rel: string, href: string): string {
  const escaped = escapeHtmlAttr(href);
  const tag = `<link rel="${rel}" href="${escaped}" />`;
  const regex = new RegExp(`<link\\s+[^>]*rel=["']${rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

export function injectSeoIntoHtml(templateHtml: string, seo: ServerRouteSeo): string {
  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  html = replaceOrInsertMeta(html, 'name', 'description', seo.description);
  if (seo.keywords) {
    html = replaceOrInsertMeta(html, 'name', 'keywords', seo.keywords);
  }
  html = replaceOrInsertMeta(html, 'name', 'robots', seo.robots);
  html = replaceOrInsertMeta(html, 'name', 'googlebot', seo.robots);
  html = replaceOrInsertMeta(html, 'name', 'bingbot', seo.robots);

  html = replaceOrInsertLink(html, 'canonical', seo.canonicalUrl);
  html = replaceOrInsertLink(html, 'image_src', seo.imageUrl);

  // Open Graph
  html = replaceOrInsertMeta(html, 'property', 'og:type', seo.ogType);
  html = replaceOrInsertMeta(html, 'property', 'og:url', seo.canonicalUrl);
  html = replaceOrInsertMeta(html, 'property', 'og:title', seo.title);
  html = replaceOrInsertMeta(html, 'property', 'og:description', seo.description);
  html = replaceOrInsertMeta(html, 'property', 'og:image', seo.imageUrl);
  html = replaceOrInsertMeta(html, 'property', 'og:image:secure_url', seo.imageUrl);
  html = replaceOrInsertMeta(html, 'property', 'og:image:alt', seo.imageAlt);

  // Twitter Cards
  html = replaceOrInsertMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = replaceOrInsertMeta(html, 'name', 'twitter:url', seo.canonicalUrl);
  html = replaceOrInsertMeta(html, 'name', 'twitter:title', seo.title);
  html = replaceOrInsertMeta(html, 'name', 'twitter:description', seo.description);
  html = replaceOrInsertMeta(html, 'name', 'twitter:image', seo.imageUrl);
  html = replaceOrInsertMeta(html, 'name', 'twitter:image:alt', seo.imageAlt);

  // Optional Google Search Console & Bing Webmaster verification tokens
  const googleToken = (
    process.env.GOOGLE_SITE_VERIFICATION ||
    process.env.VITE_GOOGLE_SITE_VERIFICATION ||
    ''
  ).trim();
  const bingToken = (
    process.env.BING_SITE_VERIFICATION ||
    process.env.VITE_BING_SITE_VERIFICATION ||
    ''
  ).trim();

  if (googleToken) {
    html = replaceOrInsertMeta(html, 'name', 'google-site-verification', googleToken);
  }
  if (bingToken) {
    html = replaceOrInsertMeta(html, 'name', 'msvalidate.01', bingToken);
  }

  // Replace root JSON-LD with route-specific Schema.org graph
  if (seo.jsonLd) {
    const safeJson = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');
    const jsonLdTag = `<script type="application/ld+json" data-seo-static-root="true">${safeJson}</script>`;
    const existingJsonLdRegex =
      /<script\s+type=["']application\/ld\+json["'][^>]*data-seo-static-root=["']true["'][^>]*>[\s\S]*?<\/script>/i;
    if (existingJsonLdRegex.test(html)) {
      html = html.replace(existingJsonLdRegex, jsonLdTag);
    } else {
      html = html.replace('</head>', `    ${jsonLdTag}\n  </head>`);
    }
  }

  return html;
}
