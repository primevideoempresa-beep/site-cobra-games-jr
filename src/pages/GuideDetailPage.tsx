import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronRight, Clock, Gamepad2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebSiteSchema,
} from '../lib/seo';
import { EDITORIAL_GUIDES, getGuideBySlug } from '../data/seoContent';
import { NotFoundPage } from './NotFoundPage';

export const GuideDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const guide = useMemo(() => getGuideBySlug(slug), [slug]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!guide) {
    return <NotFoundPage />;
  }

  const relatedGuides = EDITORIAL_GUIDES.filter((g) => guide.relatedSlugs.includes(g.slug));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Guias e Artigos', path: '/guias' },
        { name: guide.title, path: `/guias/${guide.slug}` },
      ]),
      buildArticleSchema({
        path: `/guias/${guide.slug}`,
        headline: guide.title,
        description: guide.metaDescription,
        datePublished: guide.publishedAt,
        dateModified: guide.updatedAt,
        keywords: guide.keywords,
      }),
    ],
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title={guide.seoTitle}
        description={guide.metaDescription}
        canonicalPath={`/guias/${guide.slug}`}
        keywords={guide.keywords}
        ogType="article"
        jsonLd={jsonLd}
      />

      <header className="sticky top-0 z-40 bg-blue-900/95 backdrop-blur-md border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/guias"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Guias • COBRA GAMES JR</span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <Gamepad2 className="w-4 h-4 shrink-0" />
            <span>Jogar Agora</span>
          </Link>
        </div>
      </header>

      <article className="flex-1">
        <section className="bg-gradient-to-b from-blue-900 to-slate-950 border-b border-slate-800/80 py-10 sm:py-14 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <nav aria-label="Breadcrumb" className="mb-4">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-blue-200/80">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Início
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-400/70" />
                  <Link to="/guias" className="hover:text-white transition-colors">
                    Guias
                  </Link>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-400/70" />
                  <span className="text-white font-semibold" aria-current="page">
                    {guide.category}
                  </span>
                </li>
              </ol>
            </nav>

            <div className="flex flex-wrap items-center gap-3 text-xs text-cyan-300 font-semibold mb-3">
              <Link to={`/categoria/${guide.categorySlug}`} className="hover:underline">
                {guide.category}
              </Link>
              <span className="text-slate-400 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {guide.readingTime}
              </span>
              <span className="text-slate-400">Atualizado em {guide.updatedAt}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              {guide.title}
            </h1>
            <p className="mt-4 text-sm sm:text-base md:text-lg text-blue-100/90 leading-relaxed">
              {guide.excerpt}
            </p>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
          {/* Table of contents */}
          <nav
            aria-label="Índice do guia"
            className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2.5">
              Neste guia
            </p>
            <ul className="space-y-1.5 text-sm">
              {guide.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-slate-300 hover:text-cyan-300 transition-colors"
                  >
                    • {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Sections */}
          <div className="space-y-8">
            {guide.sections.map((section) => (
              <section key={section.id} id={section.id} className="space-y-3.5 scroll-mt-24">
                <h2 className="text-xl sm:text-2xl font-black text-white">{section.heading}</h2>
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index} className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    {paragraph}
                  </p>
                ))}
                {section.tips && section.tips.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {section.tips.map((tip, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-1" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* CTA back to games */}
          <section className="bg-blue-950/60 border border-blue-800/60 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-black text-white">Pronto para jogar?</h2>
              <p className="text-sm text-blue-100/85">
                Explore os jogos grátis disponíveis no navegador e no celular no Cobra Games Jr.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to={`/categoria/${guide.categorySlug}`}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors"
              >
                Ver Jogos Relacionados
              </Link>
              <Link
                to="/lancamentos"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-bold text-sm transition-colors"
              >
                Lançamentos
              </Link>
            </div>
          </section>

          {/* Related Guides */}
          {relatedGuides.length > 0 && (
            <section className="space-y-4 pt-4 border-t border-slate-800">
              <h2 className="text-lg sm:text-xl font-black text-white">Outros Guias Recomendados</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedGuides.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/guias/${rel.slug}`}
                    className="bg-slate-900 border border-slate-800 hover:border-blue-500/40 rounded-xl p-4 transition-colors block space-y-1.5"
                  >
                    <span className="text-xs font-semibold text-cyan-300">{rel.category}</span>
                    <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{rel.excerpt}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>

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
            <Link to="/guias" className="hover:text-white transition-colors">
              Guias
            </Link>
            <Link to="/categorias" className="hover:text-white transition-colors">
              Categorias
            </Link>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
