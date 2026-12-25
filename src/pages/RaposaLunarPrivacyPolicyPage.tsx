import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Printer, ShieldCheck } from 'lucide-react';
import { SupportContactCard } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  buildAbsoluteUrl,
} from '../lib/seo';

const POLICY_CANONICAL_PATH = '/privacidade-raposa-lunar';
const POLICY_PUBLIC_URL = 'https://www.cobragamesjr.com.br/privacidade-raposa-lunar';
const POLICY_SEO_TITLE = 'Política de Privacidade | Raposa Lunar – Cobra Games JR';
const POLICY_SEO_DESCRIPTION =
  'Política de Privacidade oficial do jogo Android Raposa Lunar, da Cobra Games JR. Apresenta as práticas de privacidade e proteção de dados do aplicativo.';
const POLICY_VERSION = 'v1.0.0';
const POLICY_UPDATED_DATE = '25 de dezembro de 2026';
const POLICY_UPDATED_ISO = '2026-12-25';

const TOC_ITEMS = [
  { id: 'resumo', num: '00', label: 'Resumo Rápido' },
  { id: 'controlador', num: '01', label: 'Controlador e Escopo' },
  { id: 'dados', num: '02', label: 'Dados Coletados' },
  { id: 'finalidades', num: '03', label: 'Finalidades e Bases Legais' },
  { id: 'permissoes', num: '04', label: 'Permissões do Android' },
  { id: 'terceiros', num: '05', label: 'Serviços de Terceiros' },
  { id: 'seguranca', num: '06', label: 'Segurança e Retenção' },
  { id: 'criancas', num: '07', label: 'Crianças e Adolescentes' },
  { id: 'direitos', num: '08', label: 'Direitos do Titular' },
  { id: 'internacional', num: '09', label: 'Transferência Internacional' },
  { id: 'alteracoes', num: '10', label: 'Atualizações da Política' },
  { id: 'contato', num: '11', label: 'Contato Oficial' },
];

export const RaposaLunarPrivacyPolicyPage: React.FC = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(POLICY_PUBLIC_URL);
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
        title={POLICY_SEO_TITLE}
        description={POLICY_SEO_DESCRIPTION}
        canonicalPath={POLICY_CANONICAL_PATH}
        keywords={[
          'Política de Privacidade Raposa Lunar',
          'Raposa Lunar Cobra Games JR',
          'privacidade Raposa Lunar Android',
          'proteção de dados Raposa Lunar',
          'LGPD Cobra Games JR',
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: POLICY_CANONICAL_PATH,
              name: POLICY_SEO_TITLE,
              description: POLICY_SEO_DESCRIPTION,
              dateModified: POLICY_UPDATED_ISO,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              {
                name: 'Política de Privacidade – Raposa Lunar',
                path: POLICY_CANONICAL_PATH,
              },
            ]),
            {
              '@type': 'MobileApplication',
              '@id': `${buildAbsoluteUrl(POLICY_CANONICAL_PATH)}#app`,
              name: 'Raposa Lunar',
              operatingSystem: 'Android',
              applicationCategory: 'GameApplication',
              inLanguage: 'pt-BR',
              publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
              url: buildAbsoluteUrl(POLICY_CANONICAL_PATH),
            },
          ],
        }}
      />

      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 lg:gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-white font-black text-base tracking-tight hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-sky-400" aria-hidden="true" />
            </span>
            <span>COBRA GAMES JR</span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
            aria-label="Navegação da política"
          >
            <a
              href="#resumo"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Resumo
            </a>
            <a
              href="#dados"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Dados
            </a>
            <a
              href="#permissoes"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Permissões
            </a>
            <a
              href="#direitos"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Direitos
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Voltar ao site</span>
          </Link>
        </div>
      </header>

      {/* Editorial Header Band */}
      <section className="relative overflow-hidden bg-slate-900/70 border-b border-slate-800 py-12 sm:py-16 px-4 sm:px-6 print:bg-white print:border-slate-200 print:py-6">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/60 to-transparent print:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl print:hidden"
          aria-hidden="true"
        />

        <div className="relative max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-4 print:text-slate-600">
            <span className="text-sky-400 font-semibold print:text-slate-900">Cobra Games JR</span>
            <span aria-hidden="true">·</span>
            <span>Aplicativo Android</span>
            <span aria-hidden="true">·</span>
            <span>Versão {POLICY_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>LGPD, GDPR &amp; Google Play</span>
            <span aria-hidden="true">·</span>
            <span>Atualização: {POLICY_UPDATED_DATE}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight text-white leading-[1.14] max-w-3xl text-balance mb-4 print:text-slate-900">
            Política de Privacidade – Raposa Lunar
          </h1>

          <p className="text-base text-slate-300 leading-relaxed max-w-3xl mb-8 print:text-slate-700">
            A <strong className="font-semibold text-white print:text-slate-900">Cobra Games JR</strong>{' '}
            leva a privacidade e a segurança dos jogadores a sério. Esta Política de Privacidade
            apresenta, de forma clara e transparente, as práticas de coleta, uso, armazenamento,
            compartilhamento e proteção de dados aplicadas ao aplicativo Android{' '}
            <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>,
            em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD – Lei nº
            13.709/2018), o Marco Civil da Internet (Lei nº 12.965/2014), o Regulamento Geral sobre
            a Proteção de Dados (GDPR) e as Políticas do Programa para Desenvolvedores do Google
            Play.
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
                Controlador / Desenvolvedor
              </dt>
              <dd className="text-sm font-semibold text-white print:text-slate-900">
                Cobra Games JR
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-400 mb-1 print:text-slate-600">
                Canal de Privacidade
              </dt>
              <dd className="text-sm font-semibold">
                <a
                  href="mailto:suportecobragamesjr@gmail.com"
                  className="text-sky-400 hover:text-sky-300 hover:underline break-all select-all print:text-slate-900"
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
                {POLICY_VERSION} · {POLICY_UPDATED_DATE}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-blue-500/60 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? 'Link oficial copiado' : 'Copiar link desta política'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-blue-500/60 text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Imprimir ou salvar PDF</span>
            </button>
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
                  className="flex items-baseline gap-2.5 py-1.5 text-slate-400 hover:text-sky-300 transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-blue-400/80">
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <main className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-10 lg:p-12 max-w-[780px] w-full leading-relaxed tracking-[0.005em] print:bg-white print:border-none print:p-0 print:max-w-none">
          {/* 00. Resumo Rápido */}
          <section
            id="resumo"
            className="bg-blue-950/50 border border-blue-800/60 rounded-xl p-6 mb-10 scroll-mt-24 print:bg-slate-50 print:border-slate-300"
          >
            <h2 className="text-lg font-bold text-white mb-3 print:text-slate-900">
              Resumo Rápido
            </h2>
            <ul className="list-disc pl-5 space-y-2.5 text-sm sm:text-base text-slate-200 print:text-slate-700">
              <li>
                O acesso a esta Política de Privacidade é público e não exige login, cadastro ou
                qualquer autenticação.
              </li>
              <li>
                No aplicativo <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>,
                o progresso de jogo, personagens desbloqueados, itens da loja e configurações são
                mantidos prioritariamente de forma segura no próprio dispositivo do jogador.
              </li>
              <li>
                A Cobra Games JR <strong className="font-semibold text-white print:text-slate-900">não vende</strong>{' '}
                dados pessoais de jogadores e nunca solicita acesso à câmera, microfone, GPS,
                contatos, SMS ou chamadas telefônicas.
              </li>
              <li>
                Você pode consultar, corrigir ou solicitar a exclusão de eventuais dados a qualquer
                momento pelo e-mail{' '}
                <a
                  href="mailto:suportecobragamesjr@gmail.com"
                  className="text-sky-400 hover:text-sky-300 underline break-all print:text-slate-900"
                >
                  suportecobragamesjr@gmail.com
                </a>
                .
              </li>
            </ul>
          </section>

          {/* 1. Identificação do Controlador e Escopo */}
          <section id="controlador" className="space-y-4 scroll-mt-24">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              1. Identificação do Controlador e Escopo
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              O controlador responsável pelo tratamento dos dados relacionados ao aplicativo
              Android <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>{' '}
              é a <strong className="font-semibold text-white print:text-slate-900">Cobra Games JR</strong>,
              com portal oficial em{' '}
              <a
                href="https://www.cobragamesjr.com.br/"
                className="text-sky-400 hover:text-sky-300 underline print:text-slate-900"
              >
                https://www.cobragamesjr.com.br
              </a>
              .
            </p>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Esta política aplica-se exclusivamente ao jogo móvel{' '}
              <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>{' '}
              disponibilizado para o sistema operacional Android (Google Play), abrangendo o uso do
              aplicativo, seus menus, configurações, recursos de loja, suporte ao jogador e
              comunicações relacionadas ao jogo.
            </p>
          </section>

          {/* 2. Dados Coletados e Armazenamento */}
          <section
            id="dados"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              2. Dados Coletados e Como São Utilizados
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              O <strong className="font-semibold text-white print:text-slate-900">Raposa Lunar</strong>{' '}
              foi projetado sob o princípio da minimização de dados, tratando apenas as informações
              estritamente necessárias para o funcionamento correto do jogo, a preservação do
              progresso do jogador e a estabilidade técnica do aplicativo:
            </p>
            <ul className="list-disc pl-5 space-y-3 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Progresso de jogo e preferências locais:
                </strong>{' '}
                pontuações, fases concluídas, recordes, moedas virtuais, personagens, itens
                adquiridos na loja interna, idioma e configurações de áudio ou desempenho são
                salvos localmente no armazenamento privado do aplicativo no seu dispositivo Android.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Dados técnicos e de diagnóstico:
                </strong>{' '}
                informações técnicas não sensíveis — como modelo do aparelho, versão do sistema
                operacional Android, versão instalada do jogo e relatórios de falha (crash logs)
                fornecidos pela infraestrutura do Google Play — podem ser processadas para
                identificar erros, melhorar a taxa de quadros e garantir compatibilidade entre
                dispositivos.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Compras e restaurações via Google Play (quando disponíveis):
                </strong>{' '}
                qualquer transação de itens digitais realizada dentro do aplicativo é processada
                integralmente pelo sistema oficial de faturamento do Google Play (Google Play
                Billing). A Cobra Games JR recebe apenas códigos de confirmação e status de entrega
                do item, sem jamais acessar números de cartão de crédito, senhas ou dados bancários.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Publicidade e identificadores do dispositivo (quando aplicável):
                </strong>{' '}
                caso versões do jogo exibam anúncios por meio de parceiros certificados pelo Google
                Play (como Google AdMob), o SDK de publicidade poderá utilizar o ID de Publicidade
                do Android (<code className="font-mono text-xs bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded print:bg-slate-100 print:text-slate-900">AD_ID</code>) e sinais técnicos de dispositivo para exibição e medição de anúncios, sempre respeitando as escolhas de consentimento do jogador e a opção do Android de redefinir ou excluir o ID de publicidade.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Atendimento e suporte voluntário:
                </strong>{' '}
                caso você entre em contato conosco por e-mail para suporte técnico ou dúvidas sobre
                o Raposa Lunar, trataremos apenas o endereço de e-mail remetente e as informações
                que você optar por compartilhar na mensagem, exclusivamente para responder ao seu
                atendimento.
              </li>
            </ul>
          </section>

          {/* 3. Finalidades e Bases Legais */}
          <section
            id="finalidades"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              3. Finalidades e Bases Legais do Tratamento (LGPD)
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Todo tratamento de informações vinculado ao aplicativo Raposa Lunar ampara-se nas
              hipóteses legais previstas no art. 7º da Lei nº 13.709/2018 (LGPD):
            </p>
            <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Execução do serviço solicitado pelo usuário (art. 7º, V):
                </strong>{' '}
                executar a jogabilidade, salvar localmente personagens, itens, conquistas e
                preferências do jogador, bem como atender mensagens de suporte.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Legítimo interesse (art. 7º, IX):
                </strong>{' '}
                corrigir falhas técnicas, prevenir fraudes ou adulteração do jogo e assegurar
                estabilidade e desempenho adequados nos aparelhos Android.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Consentimento do titular (art. 7º, I):
                </strong>{' '}
                quando aplicável a recursos opcionais, preferências de privacidade ou personalização
                de anúncios conforme as configurações do dispositivo e normas regionais.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Cumprimento de obrigação legal ou regulatória (art. 7º, II):
                </strong>{' '}
                atender determinações legais, solicitações válidas de autoridades competentes e
                requisitos obrigatórios da plataforma Google Play.
              </li>
            </ul>
          </section>

          {/* 4. Permissões do Sistema Android */}
          <section
            id="permissoes"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              4. Permissões do Sistema Android
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              O aplicativo Raposa Lunar solicita exclusivamente permissões estritamente compatíveis
              com suas funcionalidades reais:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Acesso à rede (<code className="font-mono text-xs bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded print:bg-slate-100 print:text-slate-900">INTERNET</code> e{' '}
                  <code className="font-mono text-xs bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded print:bg-slate-100 print:text-slate-900">ACCESS_NETWORK_STATE</code>):
                </strong>{' '}
                utilizado para abrir links oficiais (como esta Política de Privacidade no navegador
                externo), verificar conectividade e operar integrações oficiais do Google Play.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Feedback tátil (<code className="font-mono text-xs bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded print:bg-slate-100 print:text-slate-900">VIBRATE</code>, quando aplicável):
                </strong>{' '}
                utilizado apenas para efeitos táteis durante interações no jogo, podendo ser
                ajustado pelo usuário.
              </li>
            </ul>
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-sm font-medium text-slate-200 print:bg-slate-100 print:border-slate-300 print:text-slate-900">
              O aplicativo Raposa Lunar NÃO solicita nem acessa câmera, microfone, localização GPS
              precisa, lista de contatos, mensagens SMS, registros de chamadas telefônicas ou
              arquivos pessoais da galeria do dispositivo.
            </div>
          </section>

          {/* 5. Compartilhamento e Serviços de Terceiros */}
          <section
            id="terceiros"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              5. Serviços de Terceiros e Compartilhamento de Dados
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              A Cobra Games JR <strong className="font-semibold text-white print:text-slate-900">não vende, não aluga e não comercializa</strong>{' '}
              dados pessoais de jogadores sob nenhuma hipótese. O compartilhamento técnico de dados
              ocorre apenas nos limites estritamente necessários com:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Google LLC / Google Play Services:
                </strong>{' '}
                distribuição do aplicativo, verificações de integridade, diagnósticos de
                estabilidade (Android Vitals), processamento de compras (quando aplicável) e
                serviços de publicidade certificados (quando ativos), regidos pela{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 hover:text-sky-300 underline print:text-slate-900"
                >
                  Política de Privacidade do Google
                </a>
                .
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Autoridades públicas ou judiciais:
                </strong>{' '}
                exclusivamente para cumprimento de obrigação legal ou ordem judicial válida.
              </li>
            </ul>
          </section>

          {/* 6. Segurança, Armazenamento e Retenção */}
          <section
            id="seguranca"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              6. Segurança, Armazenamento e Retenção de Dados
            </h2>
            <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Proteção em trânsito:
                </strong>{' '}
                toda comunicação externa realizada a partir do jogo ou ao acessar páginas oficiais
                da Cobra Games JR utiliza protocolo criptografado HTTPS/TLS.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Isolamento local no Android:
                </strong>{' '}
                os dados de progresso e preferências ficam armazenados no diretório privado do
                aplicativo protegido pelo modelo de segurança (sandbox) do sistema Android.
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Prazo de retenção:
                </strong>{' '}
                dados locais permanecem no seu aparelho apenas enquanto o aplicativo estiver
                instalado ou até que você limpe os dados do aplicativo nas configurações do Android
                ou desinstale o Raposa Lunar. Mensagens enviadas ao suporte por e-mail são mantidas
                somente pelo tempo necessário ao atendimento e cumprimento de obrigações legais.
              </li>
            </ul>
          </section>

          {/* 7. Privacidade de Crianças e Adolescentes */}
          <section
            id="criancas"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              7. Privacidade de Crianças e Adolescentes
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              A Cobra Games JR respeita integralmente o art. 14 da LGPD, o Estatuto da Criança e do
              Adolescente (ECA), a COPPA e a Política para Famílias do Google Play. Não coletamos
              intencionalmente dados pessoais identificáveis de crianças sem o consentimento
              verificável de seus pais ou responsáveis legais.
            </p>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Caso pais ou responsáveis identifiquem qualquer envio inadvertido de informações
              pessoais por uma criança — por exemplo, via contato de suporte por e-mail —, podem
              solicitar a exclusão imediata escrevendo para{' '}
              <a
                href="mailto:suportecobragamesjr@gmail.com"
                className="text-sky-400 hover:text-sky-300 underline break-all print:text-slate-900"
              >
                suportecobragamesjr@gmail.com
              </a>
              .
            </p>
          </section>

          {/* 8. Direitos do Titular e Controles */}
          <section
            id="direitos"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              8. Seus Direitos e Controles de Privacidade (LGPD e GDPR)
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Nos termos do art. 18 da LGPD e das normas internacionais aplicáveis, você pode
              exercer a qualquer momento os seguintes direitos:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 text-slate-300 max-w-[68ch] print:text-slate-700">
              <li>Confirmar a existência de tratamento e acessar eventuais dados mantidos sobre você;</li>
              <li>Solicitar a correção de dados incompletos, inexatos ou desatualizados;</li>
              <li>
                Solicitar a anonimização, bloqueio ou eliminação de dados desnecessários ou tratados
                com base no consentimento;
              </li>
              <li>Revogar consentimentos previamente concedidos e obter informações sobre compartilhamento;</li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Excluir dados locais no Android:
                </strong>{' '}
                acesse Configurações do Android &gt; Aplicativos &gt; Raposa Lunar &gt; Armazenamento
                e cache &gt; Limpar armazenamento, ou desinstale o aplicativo;
              </li>
              <li>
                <strong className="font-semibold text-white print:text-slate-900">
                  Gerenciar ID de Publicidade no Android:
                </strong>{' '}
                acesse Configurações do Android &gt; Google &gt; Anúncios para redefinir ou excluir
                seu identificador de publicidade.
              </li>
            </ul>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Você também pode registrar uma solicitação formal com protocolo em nossa{' '}
              <Link
                to="/central-juridica#canal-lgpd"
                className="text-sky-400 hover:text-sky-300 underline font-medium print:text-slate-900"
              >
                Central Jurídica e Canal LGPD
              </Link>{' '}
              ou diretamente pelo e-mail{' '}
              <a
                href="mailto:suportecobragamesjr@gmail.com"
                className="text-sky-400 hover:text-sky-300 underline break-all print:text-slate-900"
              >
                suportecobragamesjr@gmail.com
              </a>
              . As solicitações são analisadas e respondidas em até 15 dias corridos.
            </p>
          </section>

          {/* 9. Transferência Internacional de Dados */}
          <section
            id="internacional"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              9. Transferência Internacional de Dados
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Caso serviços de infraestrutura do Google Play ou atendimento por e-mail envolvam
              servidores localizados fora do Brasil, o tratamento observa salvaguardas contratuais,
              criptográficas e organizacionais compatíveis com o art. 33 da LGPD e com os padrões
              internacionais de proteção de dados.
            </p>
          </section>

          {/* 10. Atualizações desta Política */}
          <section
            id="alteracoes"
            className="pt-8 mt-8 border-t border-slate-800 space-y-4 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              10. Atualizações desta Política de Privacidade
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Esta Política de Privacidade pode ser atualizada periodicamente para refletir novos
              recursos no aplicativo Raposa Lunar, melhorias de segurança ou adequações legais e
              regulatórias. A versão vigente e a data da última atualização estarão sempre
              disponíveis de forma pública e gratuita no endereço oficial{' '}
              <a
                href={POLICY_PUBLIC_URL}
                className="text-sky-400 hover:text-sky-300 underline break-all print:text-slate-900"
              >
                {POLICY_PUBLIC_URL}
              </a>
              .
            </p>
          </section>

          {/* 11. Contato Oficial */}
          <section
            id="contato"
            className="pt-8 mt-8 border-t border-slate-800 space-y-5 scroll-mt-24 print:border-slate-200"
          >
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight print:text-slate-900">
              11. Contato Oficial de Privacidade e Suporte
            </h2>
            <p className="text-slate-300 max-w-[70ch] print:text-slate-700">
              Em caso de dúvidas sobre esta Política de Privacidade, práticas de segurança do jogo
              Raposa Lunar ou exercício dos seus direitos como titular de dados, fale com a equipe
              da Cobra Games JR:
            </p>
            <SupportContactCard
              title="Privacidade e Suporte — Raposa Lunar"
              description="Atendimento oficial da Cobra Games JR para dúvidas sobre privacidade, proteção de dados (LGPD) e suporte ao aplicativo Android Raposa Lunar."
              className="bg-slate-950/90 border-slate-800 print:border-slate-300"
            />
          </section>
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
            <Link to="/" className="hover:text-sky-300 transition-colors">
              Início
            </Link>
            <Link to="/central-juridica" className="hover:text-sky-300 transition-colors">
              Central Jurídica
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-sky-300 transition-colors">
              Política Geral
            </Link>
            <Link to="/termos-de-servico-raposa-lunar" className="hover:text-sky-300 transition-colors">
              Termos – Raposa Lunar
            </Link>
            <Link to="/termos-de-uso" className="hover:text-sky-300 transition-colors">
              Termos de Uso
            </Link>
            <Link to="/contato" className="hover:text-sky-300 transition-colors">
              Contato
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};
