import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Gamepad2,
  Globe,
  Headphones,
  HelpCircle,
  Lightbulb,
  Mail,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { SUPPORT_CONFIG, SUPPORT_TOPICS } from '../lib/supportConfig';
import {
  CopyableSupportEmail,
  SupportContactCard,
  SupportMailtoButton,
} from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

const TOPIC_ICON_MAP: Record<string, React.ReactNode> = {
  'acesso-site': <Globe className="w-5 h-5 text-cyan-300" />,
  'execucao-jogos': <Gamepad2 className="w-5 h-5 text-cyan-300" />,
  downloads: <Download className="w-5 h-5 text-cyan-300" />,
  'sugestoes-jogos': <Lightbulb className="w-5 h-5 text-cyan-300" />,
  denuncias: <ShieldAlert className="w-5 h-5 text-cyan-300" />,
  'problemas-tecnicos': <Wrench className="w-5 h-5 text-cyan-300" />,
  'duvidas-gerais': <HelpCircle className="w-5 h-5 text-cyan-300" />,
};

export const HelpPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const seoTitle = 'Central de Ajuda e Perguntas Frequentes | Cobra Games Jr';
  const seoDescription =
    'Encontre respostas sobre como jogar jogos online grátis no navegador, downloads no Android, problemas técnicos e atendimento oficial no Cobra Games Jr.';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/ajuda"
        keywords={[
          'ajuda cobra games jr',
          'suporte jogos online grátis',
          'como jogar no navegador',
          'Cobra Games Jr',
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: '/ajuda',
              name: seoTitle,
              description: seoDescription,
              type: 'WebPage',
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Ajuda e Suporte', path: '/ajuda' },
            ]),
            buildFaqSchema(
              SUPPORT_TOPICS.map((topic) => ({
                question: topic.title,
                answer: topic.helpAnswer,
              }))
            ),
          ],
        }}
      />
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-blue-900/95 backdrop-blur-md border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>COBRA GAMES JR</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-blue-100">
            <Link to="/" className="hover:text-white transition-colors">
              Início
            </Link>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
          </nav>

          <Link
            to="/contato"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>Contato</span>
          </Link>
        </div>
      </header>

      {/* Hero Band */}
      <section className="bg-gradient-to-b from-blue-900 to-slate-950 border-b border-slate-800/80 py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 mb-3">
            Central de Ajuda
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight max-w-3xl">
            Ajuda e {SUPPORT_CONFIG.name}
          </h1>
          <p className="mt-4 text-sm sm:text-base md:text-lg text-blue-100/90 max-w-2xl leading-relaxed">
            Encontre orientações rápidas sobre o funcionamento do Cobra Games Jr ou fale diretamente
            com o nosso canal oficial de atendimento ao público.
          </p>

          <div className="mt-8 bg-slate-900/90 border border-blue-500/30 rounded-2xl p-5 sm:p-7 max-w-3xl shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {SUPPORT_CONFIG.name}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">{SUPPORT_CONFIG.purpose}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-400">
                E-mail oficial de atendimento:
              </span>
              <CopyableSupportEmail />
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <SupportMailtoButton size="lg" />
              <Link
                to="/contato"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-sm transition-colors"
              >
                <span>Ir para página de Contato</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Help Topics */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex-1 space-y-12">
        <section className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2">
              Tipos de Atendimento
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Assuntos atendidos pelo suporte
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-2 leading-relaxed">
              Confira as orientações iniciais para cada categoria. Se ainda precisar de ajuda,
              clique em &ldquo;{SUPPORT_CONFIG.contactButtonLabel}&rdquo; para abrir seu aplicativo
              de e-mail.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SUPPORT_TOPICS.map((topic) => (
              <article
                key={topic.id}
                className="bg-slate-900 border border-slate-800 hover:border-blue-500/40 rounded-2xl p-6 space-y-3 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/25 flex items-center justify-center shrink-0">
                    {TOPIC_ICON_MAP[topic.id] || <AlertTriangle className="w-5 h-5 text-cyan-300" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-white">{topic.title}</h3>
                    <p className="text-xs text-cyan-300/90 mt-0.5">{topic.shortDescription}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed pt-1">{topic.helpAnswer}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Tips before emailing */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-lg sm:text-xl font-black text-white">
            Dicas para agilizar seu atendimento por e-mail
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-300 list-disc pl-5">
            <li>Informe o nome do jogo ou a página em que o problema ocorreu.</li>
            <li>Conte se está acessando por computador, celular (Android/iOS) ou tablet.</li>
            <li>Descreva brevemente o erro exibido ou sua sugestão para o catálogo.</li>
            <li>Para denúncias, inclua o link ou detalhes do conteúdo encontrado.</li>
          </ul>
        </section>

        {/* Bottom Support Card */}
        <SupportContactCard
          title={SUPPORT_CONFIG.name}
          description="Não encontrou a resposta que precisava? Envie sua mensagem diretamente para o e-mail oficial de suporte do Cobra Games Jr."
          showTopics={false}
        />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4 sm:px-6 text-xs sm:text-sm text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-black">
            <Gamepad2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>© 2026 COBRA GAMES JR</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={SUPPORT_CONFIG.mailto}
              className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-white font-semibold break-all"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{SUPPORT_CONFIG.email}</span>
            </a>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
