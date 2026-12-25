import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { SupportContactCard } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildAbsoluteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

const TERMS_CANONICAL_PATH = '/termos-de-servico-raposa-lunar';
const TERMS_PUBLIC_URL = 'https://www.cobragamesjr.com.br/termos-de-servico-raposa-lunar';
const PRIVACY_CANONICAL_PATH = '/privacidade-raposa-lunar';
const TERMS_SEO_TITLE = 'Termos de Serviço — Raposa Lunar | Cobra Games JR';
const TERMS_SEO_DESCRIPTION =
  'Termos de Serviço oficiais do aplicativo Android Raposa Lunar, da Cobra Games JR. Conheça as regras de uso, licença, propriedade intelectual, compras via Google Play e direitos do jogador.';
const TERMS_VERSION = 'v1.0.0';
const TERMS_UPDATED_DATE = '25 de dezembro de 2026';
const TERMS_UPDATED_ISO = '2026-12-25';

const TOC_ITEMS = [
  { id: 'resumo', num: '00', label: 'Resumo Rápido' },
  { id: 'aceitacao', num: '01', label: 'Aceitação e Escopo' },
  { id: 'elegibilidade', num: '02', label: 'Elegibilidade e Menores' },
  { id: 'licenca', num: '03', label: 'Licença de Uso' },
  { id: 'conduta', num: '04', label: 'Regras de Conduta' },
  { id: 'compras', num: '05', label: 'Itens Virtuais e Compras' },
  { id: 'terceiros', num: '06', label: 'Anúncios e Terceiros' },
  { id: 'propriedade', num: '07', label: 'Propriedade Intelectual' },
  { id: 'atualizacoes', num: '08', label: 'Atualizações e Acesso' },
  { id: 'privacidade', num: '09', label: 'Privacidade e LGPD' },
  { id: 'responsabilidade', num: '10', label: 'Responsabilidade' },
  { id: 'alteracoes', num: '11', label: 'Suspensão e Alterações' },
  { id: 'contato', num: '12', label: 'Lei Aplicável e Contato' },
];

export const RaposaLunarTermsOfServicePage: React.FC = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(TERMS_PUBLIC_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      try {
        const cleanUrl = window.location.href.split('#')[0];
        await navigator.clipboard.writeText(cleanUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans antialiased flex flex-col print:bg-white print:text-slate-900">
      <SeoHead
        title={TERMS_SEO_TITLE}
        description={TERMS_SEO_DESCRIPTION}
        canonicalPath={TERMS_CANONICAL_PATH}
        keywords={[
          'Termos de Serviço Raposa Lunar',
          'Termos de Uso Raposa Lunar',
          'Raposa Lunar Cobra Games JR',
          'Raposa Lunar Android Google Play',
          'Regras de uso Raposa Lunar',
          'Cobra Games JR',
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: TERMS_CANONICAL_PATH,
              name: TERMS_SEO_TITLE,
              description: TERMS_SEO_DESCRIPTION,
              dateModified: TERMS_UPDATED_ISO,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              {
                name: 'Termos de Serviço — Raposa Lunar',
                path: TERMS_CANONICAL_PATH,
              },
            ]),
            {
              '@type': 'MobileApplication',
              '@id': `${buildAbsoluteUrl(TERMS_CANONICAL_PATH)}#app`,
              name: 'Raposa Lunar',
              operatingSystem: 'Android',
              applicationCategory: 'GameApplication',
              inLanguage: 'pt-BR',
              publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
              url: buildAbsoluteUrl(TERMS_CANONICAL_PATH),
            },
          ],
        }}
      />

      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 lg:gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-white font-black text-base tracking-tight hover:text-violet-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-600/30 border border-purple-500/40 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-violet-300" aria-hidden="true" />
            </span>
            <span>COBRA GAMES JR</span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
            aria-label="Navegação dos termos"
          >
            <a
              href="#resumo"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Resumo
            </a>
            <a
              href="#licenca"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Licença
            </a>
            <a
              href="#conduta"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Conduta
            </a>
            <a
              href="#privacidade"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Privacidade
            </a>
            <a
              href="#contato"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Contato
            </a>
          </nav>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Voltar ao site</span>
          </Link>
        </div>
      </header>

      {/* Editorial Header Band */}
      <section className="relative overflow-hidden bg-slate-900/70 border-b border-slate-800 py-12 sm:py-16 px-4 sm:px-6 print:bg-white print:border-slate-200 print:py-6">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-500/70 to-blue-500/70 print:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-purple-600/15 blur-3xl print:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-12 w-80 h-80 rounded-full bg-blue-600/10 blur-3xl print:hidden"
          aria-hidden="true"
        />

        <div className="relative max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-4 print:text-slate-600">
            <span className="text-violet-400 font-semibold print:text-slate-900">
              Cobra Games JR
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-400 font-medium print:text-slate-700">
              Universo Raposa Lunar
            </span>
            <span aria-hidden="true">·</span>
            <span>Aplicativo Android</span>
            <span aria-hidden="true">·</span>
            <span>Versão {TERMS_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>Atualização: {TERMS_UPDATED_DATE}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight text-white leading-[1.14] max-w-3xl text-balance mb-4 print:text-slate-900">
            Termos de Serviço — Raposa Lunar
          </h1>

          <p className="text-base text-slate-300 leading-relaxed max-w-3xl mb-8 print:text-slate-700">
            Estes Termos de Serviço regulam o download, a instalação, o acesso e a utilização do
            aplicativo Android{' '}
            <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>,
            desenvolvido e publicado pela{' '}
            <strong className="font-semibold text-white print:text-slate-900">Cobra Games JR</strong>.
            Leia este documento com atenção antes de jogar, pois o uso do aplicativo implica a
            concordância integral com as regras aqui estabelecidas, em conformidade com o Código de
            Defesa do Consumidor (Lei nº 8.078/1990), o Marco Civil da Internet (Lei nº
            12.965/2014), a LGPD (Lei nº 13.709/2018) e as Políticas do Google Play.
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-slate-800 py-5 gap-5 mb-7 print:border-slate-300">
            <div>
              <dt className="text-xs font-medium text-slate-400 mb-1 print:text-slate-600">
                Aplicativo
              </dt>
              <dd className="text-sm font-semibold text-white print:text-slate-900">
                Raposa Lunar (Android)
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-400 mb-1 print:text-slate-600">
                Desenvolvedor / Titular
              </dt>
              <dd className="text-sm font-semibold text-white print:text-slate-900">
                Cobra Games JR
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-400 mb-1 print:text-slate-600">
                Suporte Oficial
              </dt>
              <dd className="text-sm font-semibold">
                <a
                  href="mailto:suportecobragamesjr@gmail.com"
                  className="text-sky-400 hover:text-violet-300 hover:underline break-all select-all print:text-slate-900"
                >
                  suportecobragamesjr@gmail.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-400 mb-1 print:text-slate-600">
                Vigência e Versão
              </dt>
              <dd className="text-sm font-semibold text-white tabular-nums print:text-slate-900">
                {TERMS_VERSION} · {TERMS_UPDATED_DATE}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-purple-500/60 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? 'Link oficial copiado' : 'Copiar link destes termos'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-purple-500/60 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Imprimir ou salvar PDF</span>
            </button>
            <Link
              to={PRIVACY_CANONICAL_PATH}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-purple-500/40 bg-purple-950/40 hover:bg-purple-900/40 hover:border-purple-400/70 text-sm font-semibold text-violet-100 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
              <span>Política de Privacidade — Raposa Lunar</span>
            </Link>
            <Link
              to="/central-juridica"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-blue-500/60 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap"
            >
              Central Jurídica e LGPD
            </Link>
          </div>
        </div>
      </section>

      {/* Main Two-Column Reading Layout */}
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-10 lg:gap-12 items-start flex-1 print:block print:py-6">
        <aside
          className="hidden lg:block sticky top-24 print:hidden"
          aria-label="Índice do documento"
        >
          <p className="text-xs font-bold text-white pb-3 mb-3 border-b border-slate-800">
            Índice do documento
          </p>
          <ul className="space-y-1 text-sm">
            {TOC_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="flex items-baseline gap-2.5 py-1.5 text-slate-400 hover:text-violet-300 transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-violet-400/80">
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <main className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-10 lg:p-12 max-w-[780px] w-full leading-relaxed tracking-[0.005em] print:bg-white print:border-none print:p-0 print:max-w-none">
          <article aria-label="Termos de Serviço completos do aplicativo Raposa Lunar">
            {/* 00. Resumo Rápido */}
            <section
              id="resumo"
              className="bg-gradient-to-br from-purple-950/50 via-slate-900/90 to-blue-950/50 border border-purple-500/35 rounded-xl p-6 mb-10 scroll-mt-24 print:bg-slate-50 print:border-slate-300"
            >
              <h2 className="text-lg font-bold text-white mb-3 print:text-slate-900">
                Resumo Rápido
              </h2>
              <ul className="list-disc pl-5 space-y-2.5 text-sm sm:text-base text-slate-200 print:text-slate-700">
                <li>
                  Esta página é pública e gratuita, não exigindo login, cadastro ou qualquer
                  autenticação para leitura.
                </li>
                <li>
                  O aplicativo{' '}
                  <strong className="font-semibold text-white print:text-slate-900">
                    Raposa Lunar
                  </strong>{' '}
                  é licenciado para uso pessoal, recreativo e não comercial em dispositivos Android
                  compatíveis.
                </li>
                <li>
                  É proibido modificar, descompilar, redistribuir sem autorização ou utilizar
                  trapaças, bots e falhas técnicas para obter vantagens indevidas no jogo.
                </li>
                <li>
                  Todo o tratamento de dados é detalhado em nossa{' '}
                  <Link
                    to={PRIVACY_CANONICAL_PATH}
                    className="text-sky-400 hover:text-violet-300 underline font-medium print:text-slate-900"
                  >
                    Política de Privacidade — Raposa Lunar
                  </Link>
                  .
                </li>
              </ul>
            </section>

            {/* 1. Aceitação dos Termos e Escopo */}
            <section id="aceitacao" className="space-y-4 scroll-mt-24">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                1. Aceitação dos Termos e Escopo
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Ao baixar, instalar, abrir ou utilizar o aplicativo Android{' '}
                <strong className="font-semibold text-white print:text-slate-900">
                  Raposa Lunar
                </strong>{' '}
                (doravante denominado simplesmente &ldquo;Aplicativo&rdquo; ou &ldquo;Jogo&rdquo;),
                você declara ter lido, compreendido e aceitado integralmente estes Termos de Serviço
                celebrados com a{' '}
                <strong className="font-semibold text-white print:text-slate-900">
                  Cobra Games JR
                </strong>
                , acessível oficialmente em{' '}
                <a
                  href="https://www.cobragamesjr.com.br/"
                  className="text-sky-400 hover:text-violet-300 underline print:text-slate-900"
                >
                  https://www.cobragamesjr.com.br
                </a>
                .
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Estes Termos aplicam-se a todas as versões oficiais do Raposa Lunar disponibilizadas
                na Google Play Store, incluindo seus conteúdos visuais, trilhas sonoras, fases,
                personagens, loja interna, recursos de progresso, atualizações e canais de suporte
                ao jogador. Caso você não concorde com qualquer disposição deste documento, não deve
                instalar ou utilizar o Aplicativo.
              </p>
            </section>

            {/* 2. Elegibilidade e Uso por Menores de Idade */}
            <section
              id="elegibilidade"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                2. Elegibilidade e Uso por Crianças e Adolescentes
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O Raposa Lunar respeita a classificação indicativa exibida na ficha oficial do jogo
                na Google Play Store. Caso o jogador seja menor de 18 (dezoito) anos ou legalmente
                incapaz conforme a legislação do seu país de residência, o uso do Aplicativo deve
                ocorrer sob a ciência, supervisão e autorização de seus pais ou responsáveis legais,
                que assumem integral responsabilidade pela observância destes Termos.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Eventuais compras no aplicativo ou ajustes de privacidade no dispositivo Android
                devem ser gerenciados exclusivamente pelos responsáveis legais por meio dos
                controles parentais e de autenticação do Google Play.
              </p>
            </section>

            {/* 3. Licença de Uso Limitada */}
            <section
              id="licenca"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                3. Licença de Uso Limitada
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Sujeito ao cumprimento contínuo destes Termos, a Cobra Games JR concede a você uma
                licença limitada, pessoal, não exclusiva, intransferível, não sublicenciável e
                revogável para baixar, instalar e executar o Raposa Lunar em dispositivos Android de
                sua propriedade ou controle, exclusivamente para fins de entretenimento pessoal e
                não comercial.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O Aplicativo é licenciado, e não vendido. Nenhum direito de propriedade sobre o
                código-fonte, assets gráficos, personagens, mecânicas ou marcas do Raposa Lunar é
                transferido ao usuário por força destes Termos.
              </p>
            </section>

            {/* 4. Regras de Conduta e Uso Justo */}
            <section
              id="conduta"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                4. Regras de Conduta, Integridade e Uso Justo
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Para preservar uma experiência justa, segura e estável a todos os jogadores do
                universo Raposa Lunar, você concorda em não praticar nenhuma das condutas abaixo:
              </p>
              <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Engenharia reversa e adulteração:
                  </strong>{' '}
                  copiar, modificar, adaptar, traduzir, descompilar, desmontar, extrair recursos ou
                  tentar obter o código-fonte do Aplicativo, salvo nos limites expressamente
                  permitidos por lei.
                </li>
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Trapaças e automação não autorizada:
                  </strong>{' '}
                  utilizar cheats, hacks, mods, emuladores adulterados, scripts, bots ou explorar
                  erros técnicos (bugs/glitches) para alterar pontuações, moedas virtuais,
                  personagens ou desbloqueios.
                </li>
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Redistribuição ilícita:
                  </strong>{' '}
                  publicar, hospedar, comercializar, alugar ou redistribuir arquivos APK/AAB
                  modificados ou não oficiais do Raposa Lunar fora dos canais autorizados pela Cobra
                  Games JR.
                </li>
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Violação de segurança e abuso:
                  </strong>{' '}
                  interferir nos sistemas técnicos, APIs, serviços de anúncios ou fluxos de
                  faturamento do Google Play vinculados ao Aplicativo, ou utilizar o jogo para
                  qualquer finalidade ilegal.
                </li>
              </ul>
            </section>

            {/* 5. Itens Virtuais, Moedas e Compras no Aplicativo */}
            <section
              id="compras"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                5. Itens Virtuais, Moedas e Compras no Aplicativo
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O Raposa Lunar pode oferecer moedas virtuais, personagens, visuais, melhorias e
                outros itens digitais desbloqueáveis por meio de progresso na jogabilidade ou,
                quando disponibilizados, por compras dentro do aplicativo processadas exclusivamente
                pelo sistema oficial de faturamento do Google Play (Google Play Billing).
              </p>
              <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Natureza digital dos itens:
                  </strong>{' '}
                  moedas e itens virtuais não possuem valor monetário real fora do Aplicativo, não
                  podem ser resgatados em dinheiro e não podem ser transferidos, vendidos ou
                  trocados entre usuários fora dos mecanismos oficiais do jogo.
                </li>
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Pagamentos e reembolsos:
                  </strong>{' '}
                  todas as cobranças, confirmações de pagamento, impostos aplicáveis e eventuais
                  pedidos de cancelamento ou reembolso seguem os termos e procedimentos oficiais do
                  Google Play, sem prejuízo dos direitos garantidos ao consumidor pela legislação
                  brasileira vigente.
                </li>
                <li>
                  <strong className="font-semibold text-white print:text-slate-900">
                    Balanceamento e evolução do jogo:
                  </strong>{' '}
                  a Cobra Games JR reserva-se o direito de ajustar atributos, preços em moedas
                  virtuais, disponibilidade de itens e regras de progressão para manter o equilíbrio
                  técnico e a qualidade da jogabilidade.
                </li>
              </ul>
            </section>

            {/* 6. Publicidade e Serviços de Terceiros */}
            <section
              id="terceiros"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                6. Publicidade e Serviços de Terceiros
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Para manter o Raposa Lunar acessível e financiar melhorias contínuas, versões do
                Aplicativo podem exibir anúncios ou recompensas opcionais fornecidos por redes de
                publicidade certificadas pelo Google Play (como Google AdMob), bem como integrar
                recursos da infraestrutura do Google Play Services.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O uso de serviços de terceiros — incluindo o Google Play e eventuais links externos
                acessados a partir de anúncios — está sujeito aos termos de serviço e políticas de
                privacidade dos respectivos provedores. A Cobra Games JR não controla nem se
                responsabiliza por conteúdos, produtos ou práticas de sites externos de terceiros.
              </p>
            </section>

            {/* 7. Propriedade Intelectual */}
            <section
              id="propriedade"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                7. Propriedade Intelectual
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Todos os direitos de propriedade intelectual relacionados ao{' '}
                <strong className="font-semibold text-white print:text-slate-900">
                  Raposa Lunar
                </strong>{' '}
                e à marca{' '}
                <strong className="font-semibold text-white print:text-slate-900">
                  Cobra Games JR
                </strong>{' '}
                — incluindo nome, logotipo, identidade visual, personagens, ilustrações, cenários,
                animações, interfaces, efeitos sonoros, músicas, textos e código-fonte — pertencem
                exclusivamente à Cobra Games JR ou a seus respectivos licenciantes, sendo protegidos
                pela Lei de Direitos Autorais (Lei nº 9.610/1998), pela Lei da Propriedade
                Industrial (Lei nº 9.279/1996) e por tratados internacionais aplicáveis.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                É proibida a reprodução, distribuição, exibição comercial ou criação de obras
                derivadas a partir de qualquer elemento do Aplicativo sem autorização prévia e por
                escrito da Cobra Games JR.
              </p>
            </section>

            {/* 8. Atualizações, Disponibilidade e Armazenamento Local */}
            <section
              id="atualizacoes"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                8. Atualizações, Disponibilidade e Progresso Local
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                A Cobra Games JR pode disponibilizar atualizações, correções de segurança, novas
                fases, ajustes de desempenho ou alterações de compatibilidade no Android por meio da
                Google Play Store. Algumas atualizações podem ser necessárias para continuar
                utilizando determinados recursos do Aplicativo.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O progresso de jogo e as preferências do Raposa Lunar são armazenados
                prioritariamente de forma local no dispositivo Android. A desinstalação do
                Aplicativo, a limpeza manual de dados nas configurações do sistema, a troca ou a
                restauração de fábrica do aparelho podem resultar na perda do progresso salvo
                localmente, sem que isso caracterize falha do Aplicativo.
              </p>
            </section>

            {/* 9. Privacidade e Proteção de Dados */}
            <section
              id="privacidade"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                9. Privacidade e Proteção de Dados
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                A proteção da sua privacidade é parte integrante do uso do Raposa Lunar. Todas as
                informações sobre coleta mínima de dados técnicos, armazenamento local, permissões
                do Android, uso de serviços do Google Play e direitos do titular segundo a LGPD e o
                GDPR estão descritas de forma transparente em nossa Política de Privacidade oficial.
              </p>
              <div className="p-5 rounded-xl bg-slate-950/90 border border-purple-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:bg-slate-100 print:border-slate-300">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white print:text-slate-900">
                    Política de Privacidade — Raposa Lunar
                  </p>
                  <p className="text-xs sm:text-sm text-slate-400 print:text-slate-700">
                    Consulte integralmente como protegemos seus dados no aplicativo Android Raposa
                    Lunar.
                  </p>
                </div>
                <Link
                  to={PRIVACY_CANONICAL_PATH}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 print:hidden"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Ler Política de Privacidade</span>
                </Link>
              </div>
            </section>

            {/* 10. Isenção de Garantias e Limitação de Responsabilidade */}
            <section
              id="responsabilidade"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                10. Isenção de Garantias e Limitação de Responsabilidade
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O Raposa Lunar é fornecido &ldquo;no estado em que se encontra&rdquo; e
                &ldquo;conforme disponibilidade&rdquo;. Embora a Cobra Games JR adote boas práticas
                de engenharia, segurança e testes para oferecer uma experiência fluida, não é
                possível garantir que o Aplicativo opere sem interrupções ou seja compatível com
                todos os modelos de dispositivos, versões personalizadas do Android ou condições de
                rede.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Na máxima extensão permitida pela legislação aplicável — respeitando integralmente
                os direitos inderrogáveis previstos no Código de Defesa do Consumidor brasileiro —,
                a Cobra Games JR não se responsabiliza por danos indiretos, incidentais ou
                decorrentes de uso indevido do Aplicativo, instalação de versões modificadas obtidas
                fora da Google Play Store, falhas de conexão de internet ou perda de progresso local
                causada por ação do usuário ou defeito do aparelho.
              </p>
            </section>

            {/* 11. Suspensão, Encerramento e Alterações destes Termos */}
            <section
              id="alteracoes"
              className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                11. Suspensão, Encerramento e Alterações dos Termos
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                O descumprimento grave destes Termos poderá resultar na revogação da licença de uso
                concedida ao usuário infrator, sem prejuízo das medidas legais cabíveis. Você pode
                encerrar o uso do Aplicativo a qualquer momento bastando desinstalá-lo do seu
                dispositivo Android.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                A Cobra Games JR poderá atualizar estes Termos de Serviço periodicamente para
                refletir evoluções do Raposa Lunar, novos recursos ou exigências legais e da Google
                Play. A versão vigente e a data da última atualização permanecerão sempre publicadas
                de forma aberta e acessível em{' '}
                <a
                  href={TERMS_PUBLIC_URL}
                  className="text-sky-400 hover:text-violet-300 underline break-all print:text-slate-900"
                >
                  {TERMS_PUBLIC_URL}
                </a>
                . O uso continuado do Aplicativo após a publicação das atualizações representa a
                aceitação dos Termos revisados.
              </p>
            </section>

            {/* 12. Legislação Aplicável, Foro e Contato Oficial */}
            <section
              id="contato"
              className="pt-8 mt-8 border-t border-slate-800 space-y-5 scroll-mt-24 print:border-slate-200"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
                12. Legislação Aplicável, Foro e Contato Oficial
              </h2>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Estes Termos de Serviço são regidos pelas leis da República Federativa do Brasil.
                Eventuais controvérsias relacionadas à interpretação ou aplicação deste documento
                observarão a competência legal prevista na legislação brasileira, preservando-se o
                foro do domicílio do consumidor quando aplicável nos termos do Código de Defesa do
                Consumidor.
              </p>
              <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
                Em caso de dúvidas sobre estes Termos de Serviço, sugestões, suporte técnico ou
                comunicações oficiais referentes ao aplicativo Android Raposa Lunar, entre em
                contato com a equipe da Cobra Games JR:
              </p>
              <SupportContactCard
                title="Suporte e Atendimento Oficial — Raposa Lunar"
                description="Canal oficial da Cobra Games JR para dúvidas sobre os Termos de Serviço, direitos do usuário e suporte ao aplicativo Android Raposa Lunar."
                className="bg-slate-950/90 border-slate-800 print:border-slate-300"
              />
            </section>
          </article>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/90 py-8 px-4 sm:px-6 text-sm text-slate-400 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>© 2026 COBRA GAMES JR. Todos os direitos reservados.</div>
          <nav
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
            aria-label="Links institucionais"
          >
            <Link to="/" className="hover:text-violet-300 transition-colors">
              Início
            </Link>
            <Link
              to={PRIVACY_CANONICAL_PATH}
              className="text-violet-300 hover:text-sky-300 font-medium transition-colors"
            >
              Privacidade – Raposa Lunar
            </Link>
            <Link to="/central-juridica" className="hover:text-violet-300 transition-colors">
              Central Jurídica
            </Link>
            <Link to="/termos-de-uso" className="hover:text-violet-300 transition-colors">
              Termos Gerais
            </Link>
            <Link to="/contato" className="hover:text-violet-300 transition-colors">
              Contato
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};
