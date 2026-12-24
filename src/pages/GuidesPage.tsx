import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Clock, Gamepad2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildItemListSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';
import { CATEGORY_SEO_CATALOG, EDITORIAL_GUIDES } from '../data/seoContent';

export const GuidesPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const seoTitle = 'Guias e Dicas de Jogos Online Grátis | Cobra Games Jr';
  const seoDescription =
    'Leia artigos e guias originais sobre jogos online grátis no navegador sem baixar, desempenho no celular, modo tela cheia e dicas de corrida e arcade no Cobra Games Jr.';

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildOrganizationSchema(),
        buildWebSiteSchema(),
        buildWebPageSchema({
          path: '/guias',
          name: seoTitle,
          description: seoDescription,
          type: 'CollectionPage',
        }),
        buildBreadcrumbSchema([
          { name: 'Início', path: '/' },
          { name: 'Guias e Artigos', path: '/guias' },
        ]),
        buildItemListSchema({
          name: 'Guias e Artigos Cobra Games Jr',
          description: seoDescription,
          items: EDITORIAL_GUIDES.map((guide) => ({
            name: guide.title,
            path: `/guias/${guide.slug}`,
          })),
        }),
      ],
    }),
    []
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/guias"
        keywords={[
          'guias de jogos online',
          'dicas de jogos grátis',
          'jogos para navegador',
          'jogos online sem baixar',
          'jogos para Android',
          'Cobra Games Jr',
        ]}
        jsonLd={jsonLd}
      />

      <header className="sticky top-0 z-40 bg-blue-900/95 backdrop-blur-md border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>COBRA GAMES JR</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-blue-100">
            <Link to="/lancamentos" className="hover:text-white transition-colors">
              Lançamentos
            </Link>
            <Link to="/categorias" className="hover:text-white transition-colors">
              Categorias
            </Link>
            <Link to="/populares" className="hover:text-white transition-colors">
              Populares
            </Link>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
          </nav>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <Gamepad2 className="w-4 h-4 shrink-0" />
            <span>Ir para os Jogos</span>
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-b from-blue-900 to-slate-950 border-b border-slate-800/80 py-10 sm:py-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-blue-200/80">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Início
                </Link>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ChevronRight className="w-3.5 h-3.5 text-blue-400/70" />
                <span className="text-white font-semibold" aria-current="page">
                  Guias e Artigos
                </span>
              </li>
            </ol>
          </nav>

          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 mb-2">
            Conteúdo Original Cobra Games Jr
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight max-w-4xl">
            Guias, Dicas e Artigos sobre Jogos Grátis
          </h1>
          <p className="mt-3 text-sm sm:text-base md:text-lg text-blue-100/90 max-w-3xl leading-relaxed">
            Conteúdos práticos preparados pela equipe do Cobra Games Jr para ajudar você a jogar
            online sem baixar, melhorar o desempenho no celular e descobrir novos estilos de jogos
            gratuitos.
          </p>
        </div>
      </section>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex-1 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {EDITORIAL_GUIDES.map((guide) => (
            <article
              key={guide.slug}
              className="bg-slate-900 border border-slate-800 hover:border-blue-500/40 rounded-2xl p-6 flex flex-col justify-between gap-4 transition-colors shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <Link
                    to={`/categoria/${guide.categorySlug}`}
                    className="font-bold text-cyan-300 hover:underline"
                  >
                    {guide.category}
                  </Link>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {guide.readingTime}
                  </span>
                </div>

                <h2 className="text-xl font-black text-white leading-snug">
                  <Link
                    to={`/guias/${guide.slug}`}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    {guide.title}
                  </Link>
                </h2>

                <p className="text-sm text-slate-300 leading-relaxed">{guide.excerpt}</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">Atualizado em {guide.updatedAt}</span>
                <Link
                  to={`/guias/${guide.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300 hover:text-white transition-colors"
                >
                  <span>Ler guia</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Internal Links to Categories */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-white font-black text-lg">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <h2>Explore também nossas categorias de jogos</h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {CATEGORY_SEO_CATALOG.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categoria/${cat.slug}`}
                className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-sm font-semibold text-slate-200 hover:text-white transition-colors"
              >
                Jogos de {cat.name}
              </Link>
            ))}
          </div>
        </section>
      </main>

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
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
