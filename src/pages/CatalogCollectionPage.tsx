import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Compass,
  Flame,
  Gamepad2,
  Grid,
  Play,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { CatalogService, type PublicGameItem } from '../services/catalogService';
import { otherGames } from '../data';
import { SeoHead } from '../components/SeoHead';
import {
  SITE_NAME,
  buildBreadcrumbSchema,
  buildItemListSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  getCategorySlug,
  getGameCanonicalPath,
  getGameImageAlt,
  getGamePlatforms,
  slugifyText,
} from '../lib/seo';
import {
  CATEGORY_SEO_CATALOG,
  EDITORIAL_GUIDES,
  resolveCategorySeoInfo,
} from '../data/seoContent';

export type CatalogCollectionMode =
  | 'lancamentos'
  | 'novidades'
  | 'populares'
  | 'recomendados'
  | 'categorias'
  | 'categoria';

interface CatalogCollectionPageProps {
  mode: CatalogCollectionMode;
}

const HUB_CONFIG: Record<
  Exclude<CatalogCollectionMode, 'categoria'>,
  {
    path: string;
    breadcrumbLabel: string;
    eyebrow: string;
    headline: string;
    intro: string;
    seoTitle: string;
    metaDescription: string;
    keywords: string[];
  }
> = {
  lancamentos: {
    path: '/lancamentos',
    breadcrumbLabel: 'Lançamentos',
    eyebrow: 'Novos Jogos no Portal',
    headline: 'Lançamentos de Jogos Online Grátis',
    intro:
      'Confira os lançamentos mais recentes do Cobra Games Jr. Jogue títulos novos direto no navegador sem baixar ou acesse os links oficiais para Android e celular.',
    seoTitle: 'Lançamentos de Jogos Online Grátis | Cobra Games Jr',
    metaDescription:
      'Descubra os lançamentos de jogos online grátis e jogos novos para jogar direto no navegador sem baixar ou no celular Android no Cobra Games Jr.',
    keywords: [
      'lançamentos de jogos',
      'jogos novos',
      'jogos online grátis',
      'jogos para navegador',
      'jogos online sem baixar',
      'Cobra Games Jr',
    ],
  },
  novidades: {
    path: '/novidades',
    breadcrumbLabel: 'Novidades',
    eyebrow: 'Atualizações e Estreias',
    headline: 'Novidades e Jogos Novos no Cobra Games Jr',
    intro:
      'Acompanhe as novidades do nosso catálogo: jogos recém-adicionados, melhorias de desempenho, novos modos de tela e guias práticos para jogar melhor.',
    seoTitle: 'Novidades e Jogos Novos Grátis | Cobra Games Jr',
    metaDescription:
      'Veja as novidades, atualizações e jogos novos gratuitos do Cobra Games Jr para jogar online sem baixar ou baixar no Android.',
    keywords: [
      'jogos novos',
      'lançamentos de jogos',
      'novidades cobra games jr',
      'jogos gratuitos para jogar',
      'Cobra Games Jr',
    ],
  },
  populares: {
    path: '/populares',
    breadcrumbLabel: 'Mais Populares',
    eyebrow: 'Favoritos dos Jogadores',
    headline: 'Jogos Mais Populares Grátis Online',
    intro:
      'Os jogos em destaque e mais procurados pela comunidade do Cobra Games Jr. Partidas instantâneas para navegador e opções oficiais gratuitas para celular.',
    seoTitle: 'Jogos Mais Populares Online Grátis | Cobra Games Jr',
    metaDescription:
      'Jogue os jogos online grátis mais populares do Cobra Games Jr. Ação, corrida, aventura e arcade direto no navegador sem baixar.',
    keywords: [
      'jogos online grátis',
      'jogos mais populares',
      'jogos gratuitos para jogar',
      'jogos para navegador',
      'Cobra Games Jr',
    ],
  },
  recomendados: {
    path: '/recomendados',
    breadcrumbLabel: 'Recomendados',
    eyebrow: 'Curadoria Cobra Games Jr',
    headline: 'Jogos Recomendados para Jogar Agora',
    intro:
      'Seleção especial de jogos gratuitos leves, responsivos e fáceis de começar em qualquer dispositivo — perfeitos para jogar no computador, tablet ou celular.',
    seoTitle: 'Jogos Recomendados Grátis para Navegador e Android | Cobra Games Jr',
    metaDescription:
      'Confira os jogos recomendados gratuitos do Cobra Games Jr para jogar no navegador sem baixar ou no celular Android.',
    keywords: [
      'jogos gratuitos para jogar',
      'jogos recomendados',
      'jogos online sem baixar',
      'jogos para Android',
      'Cobra Games Jr',
    ],
  },
  categorias: {
    path: '/categorias',
    breadcrumbLabel: 'Categorias',
    eyebrow: 'Explore por Estilo',
    headline: 'Categorias de Jogos Online Grátis',
    intro:
      'Navegue pelos estilos disponíveis no Cobra Games Jr: ação, corrida, aventura, arcade, casual e 3D. Escolha sua categoria favorita e comece a jogar grátis.',
    seoTitle: 'Categorias de Jogos Online Grátis: Ação, Corrida e Aventura | Cobra Games Jr',
    metaDescription:
      'Explore todas as categorias de jogos online grátis do Cobra Games Jr: jogos de ação, corrida, aventura, arcade, casual e 3D para navegador e Android.',
    keywords: [
      'jogos de ação',
      'jogos de corrida',
      'jogos de aventura',
      'jogos online grátis',
      'baixar jogos grátis',
      'Cobra Games Jr',
    ],
  },
};

export const CatalogCollectionPage: React.FC<CatalogCollectionPageProps> = ({ mode }) => {
  const { slug } = useParams<{ slug?: string }>();
  const [games, setGames] = useState<PublicGameItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode, slug]);

  useEffect(() => {
    let active = true;
    const loadGames = async () => {
      setIsLoading(true);
      const res = await CatalogService.getGamesCatalog();
      if (!active) return;

      if (res.items.length > 0) {
        setGames(res.items);
      } else {
        setGames(
          otherGames.map((g) => ({
            ...g,
            active: true,
          }))
        );
      }
      setIsLoading(false);
    };

    loadGames();
    return () => {
      active = false;
    };
  }, []);

  const categoryInfo = useMemo(() => {
    if (mode !== 'categoria') return null;
    return resolveCategorySeoInfo(slug || 'acao');
  }, [mode, slug]);

  const dynamicCategories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; count: number }>();
    CATEGORY_SEO_CATALOG.forEach((cat) => {
      map.set(cat.slug, { slug: cat.slug, name: cat.name, count: 0 });
    });

    games.forEach((game) => {
      const info = resolveCategorySeoInfo(game.category || 'Geral');
      const existing = map.get(info.slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(info.slug, { slug: info.slug, name: info.name, count: 1 });
      }
    });

    return Array.from(map.values());
  }, [games]);

  const filteredGames = useMemo(() => {
    const list = [...games];
    if (mode === 'categoria' && categoryInfo) {
      return list.filter((g) => {
        const gameCatSlug = getCategorySlug(g.category || '');
        const gameTitleSlug = slugifyText(g.title || '');
        return (
          gameCatSlug === categoryInfo.slug ||
          categoryInfo.matchAliases.includes(gameCatSlug) ||
          (categoryInfo.slug === '3d' && gameTitleSlug.includes('3d'))
        );
      });
    }

    if (mode === 'populares') {
      return list.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
    }

    if (mode === 'recomendados') {
      return list.sort((a, b) => {
        const scoreA = (a.isFeatured ? 2 : 0) + (a.iframeUrl ? 1 : 0);
        const scoreB = (b.isFeatured ? 2 : 0) + (b.iframeUrl ? 1 : 0);
        return scoreB - scoreA;
      });
    }

    if (mode === 'lancamentos' || mode === 'novidades') {
      return list.reverse();
    }

    return list;
  }, [games, mode, categoryInfo]);

  const pageMeta = useMemo(() => {
    if (mode === 'categoria' && categoryInfo) {
      return {
        path: `/categoria/${categoryInfo.slug}`,
        breadcrumbLabel: categoryInfo.name,
        eyebrow: `Categoria • ${categoryInfo.name}`,
        headline: categoryInfo.headline,
        intro: categoryInfo.intro,
        seoTitle: categoryInfo.seoTitle,
        metaDescription: categoryInfo.metaDescription,
        keywords: categoryInfo.keywords,
      };
    }
    return HUB_CONFIG[mode === 'categoria' ? 'categorias' : mode];
  }, [mode, categoryInfo]);

  const breadcrumbs = useMemo(() => {
    if (mode === 'categoria' && categoryInfo) {
      return [
        { name: 'Início', path: '/' },
        { name: 'Categorias', path: '/categorias' },
        { name: categoryInfo.name, path: `/categoria/${categoryInfo.slug}` },
      ];
    }
    return [
      { name: 'Início', path: '/' },
      { name: pageMeta.breadcrumbLabel, path: pageMeta.path },
    ];
  }, [mode, categoryInfo, pageMeta]);

  const jsonLd = useMemo(() => {
    const graph: Array<Record<string, any>> = [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildWebPageSchema({
        path: pageMeta.path,
        name: pageMeta.seoTitle,
        description: pageMeta.metaDescription,
        type: 'CollectionPage',
      }),
      buildBreadcrumbSchema(breadcrumbs),
    ];

    if (filteredGames.length > 0) {
      graph.push(
        buildItemListSchema({
          name: pageMeta.headline,
          description: pageMeta.metaDescription,
          items: filteredGames.map((g) => ({
            name: g.title,
            path: getGameCanonicalPath(g),
            image: g.image,
          })),
        })
      );
    }

    return {
      '@context': 'https://schema.org',
      '@graph': graph,
    };
  }, [pageMeta, breadcrumbs, filteredGames]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title={pageMeta.seoTitle}
        description={pageMeta.metaDescription}
        canonicalPath={pageMeta.path}
        keywords={pageMeta.keywords}
        jsonLd={jsonLd}
      />

      {/* Header */}
      <header className="sticky top-0 z-40 bg-blue-900/95 backdrop-blur-md border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>COBRA GAMES JR</span>
          </Link>

          <nav
            aria-label="Navegação principal do portal"
            className="hidden md:flex items-center gap-5 text-sm font-semibold text-blue-100"
          >
            <Link to="/lancamentos" className="hover:text-white transition-colors">
              Lançamentos
            </Link>
            <Link to="/categorias" className="hover:text-white transition-colors">
              Categorias
            </Link>
            <Link to="/populares" className="hover:text-white transition-colors">
              Populares
            </Link>
            <Link to="/recomendados" className="hover:text-white transition-colors">
              Recomendados
            </Link>
            <Link to="/guias" className="hover:text-white transition-colors">
              Guias
            </Link>
          </nav>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <Gamepad2 className="w-4 h-4 shrink-0" />
            <span>Todos os Jogos</span>
          </Link>
        </div>
      </header>

      {/* Hero Band */}
      <section className="bg-gradient-to-b from-blue-900 to-slate-950 border-b border-slate-800/80 py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-blue-200/80">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <li key={crumb.path} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-blue-400/70" />}
                    {isLast ? (
                      <span className="text-white font-semibold" aria-current="page">
                        {crumb.name}
                      </span>
                    ) : (
                      <Link to={crumb.path} className="hover:text-white transition-colors">
                        {crumb.name}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 mb-2">
            {pageMeta.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight max-w-4xl">
            {pageMeta.headline}
          </h1>
          <p className="mt-3 text-sm sm:text-base md:text-lg text-blue-100/90 max-w-3xl leading-relaxed">
            {pageMeta.intro}
          </p>

          {/* Quick Hub Navigation */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              to="/lancamentos"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                mode === 'lancamentos'
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Lançamentos</span>
            </Link>
            <Link
              to="/novidades"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                mode === 'novidades'
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Novidades</span>
            </Link>
            <Link
              to="/populares"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                mode === 'populares'
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Mais Populares</span>
            </Link>
            <Link
              to="/recomendados"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                mode === 'recomendados'
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Recomendados</span>
            </Link>
            <Link
              to="/categorias"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                mode === 'categorias' || mode === 'categoria'
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Categorias</span>
            </Link>
          </div>
        </div>
      </section>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex-1 space-y-12">
        {/* Category Directory Grid */}
        <section aria-labelledby="categorias-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="categorias-heading" className="text-lg sm:text-xl font-black text-white">
              Explorar por Categoria
            </h2>
            {mode === 'categoria' && (
              <Link
                to="/categorias"
                className="text-xs sm:text-sm font-semibold text-cyan-300 hover:text-white transition-colors"
              >
                Ver todas as categorias
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {dynamicCategories.map((cat) => {
              const isSelected = mode === 'categoria' && categoryInfo?.slug === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  to={`/categoria/${cat.slug}`}
                  className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600/20 border-blue-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-blue-500/50 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="font-bold text-sm">{cat.name}</span>
                  <span className="text-xs text-slate-400">
                    {cat.count === 1 ? '1 jogo' : `${cat.count} jogos`}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Games Listing */}
        <section aria-labelledby="jogos-lista-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 id="jogos-lista-heading" className="text-xl sm:text-2xl font-black text-white">
                {mode === 'categoria' && categoryInfo
                  ? `Jogos de ${categoryInfo.name}`
                  : 'Catálogo Disponível'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Clique em qualquer jogo para abrir a página completa, jogar no navegador ou acessar
                o download oficial.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {filteredGames.length}{' '}
              {filteredGames.length === 1 ? 'jogo encontrado' : 'jogos encontrados'}
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 animate-pulse h-44"
                />
              ))}
            </div>
          ) : filteredGames.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredGames.map((game) => {
                const canonicalPath = getGameCanonicalPath(game);
                const gameCategorySlug = getCategorySlug(game.category || 'geral');
                const platforms = getGamePlatforms(game);

                return (
                  <article
                    key={game.id}
                    className="bg-slate-900 border border-slate-800 hover:border-blue-500/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all shadow-lg"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3.5">
                        <Link
                          to={canonicalPath}
                          className="w-14 h-14 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center"
                        >
                          {game.image ? (
                            <img
                              src={game.image}
                              alt={getGameImageAlt(game)}
                              width={56}
                              height={56}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Gamepad2 className="w-6 h-6 text-blue-400" />
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                            <Link
                              to={canonicalPath}
                              className="hover:text-cyan-300 transition-colors"
                            >
                              {game.title}
                            </Link>
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            <Link
                              to={`/categoria/${gameCategorySlug}`}
                              className="text-cyan-300 hover:underline font-semibold"
                            >
                              {game.category}
                            </Link>
                            {game.isFeatured && (
                              <span className="text-amber-300 font-semibold">• Destaque</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {game.description ||
                          game.stats ||
                          `Jogue ${game.title} gratuitamente no ${SITE_NAME} direto no navegador ou no celular.`}
                      </p>

                      <p className="text-[11px] text-slate-400">
                        Plataformas: {platforms.join(' • ')}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
                      <Link
                        to={canonicalPath}
                        className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors ${
                          game.isUnderMaintenance
                            ? 'bg-amber-600/20 text-amber-300 border border-amber-500/30 hover:bg-amber-600/30'
                            : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                      >
                        {game.isUnderMaintenance ? (
                          <>
                            <Wrench className="w-4 h-4 shrink-0" />
                            <span>Ver Detalhes</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current shrink-0" />
                            <span>Jogar Grátis</span>
                          </>
                        )}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
              <p className="text-base font-bold text-white">
                Ainda não há jogos cadastrados nesta categoria.
              </p>
              <p className="text-sm text-slate-400 max-w-lg mx-auto">
                Novos títulos são adicionados continuamente ao catálogo do {SITE_NAME}. Explore
                outras categorias ou confira todos os jogos disponíveis na página inicial.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors"
                >
                  Ver Todos os Jogos
                </Link>
                <Link
                  to="/lancamentos"
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm transition-colors"
                >
                  Ver Lançamentos
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Related Editorial Guides for internal linking & topical authority */}
        <section
          aria-labelledby="guias-relacionados-heading"
          className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Conteúdo e Dicas
              </p>
              <h2
                id="guias-relacionados-heading"
                className="text-xl sm:text-2xl font-black text-white mt-0.5"
              >
                Guias para Aproveitar Melhor os Jogos
              </h2>
            </div>
            <Link
              to="/guias"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300 hover:text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Ver todos os guias</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {EDITORIAL_GUIDES.slice(0, 2).map((guide) => (
              <Link
                key={guide.slug}
                to={`/guias/${guide.slug}`}
                className="bg-slate-950/70 border border-slate-800 hover:border-blue-500/40 rounded-xl p-4 transition-colors block space-y-1.5"
              >
                <span className="text-xs font-semibold text-cyan-300">
                  {guide.category} • {guide.readingTime}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                  {guide.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                  {guide.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4 sm:px-6 text-xs sm:text-sm text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-black">
            <Gamepad2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>© 2026 COBRA GAMES JR</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/" className="hover:text-white transition-colors">
              Início
            </Link>
            <Link to="/lancamentos" className="hover:text-white transition-colors">
              Lançamentos
            </Link>
            <Link to="/categorias" className="hover:text-white transition-colors">
              Categorias
            </Link>
            <Link to="/guias" className="hover:text-white transition-colors">
              Guias
            </Link>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
