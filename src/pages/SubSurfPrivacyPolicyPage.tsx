import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Printer } from 'lucide-react';
import { SupportContactCard } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

const TOC_ITEMS = [
  { id: 'resumo', num: '00', label: 'Resumo Rápido' },
  { id: 'controlador', num: '01', label: 'Identificação do Controlador' },
  { id: 'dados', num: '02', label: 'Dados Coletados' },
  { id: 'finalidades', num: '03', label: 'Finalidades do Tratamento' },
  { id: 'permissoes', num: '04', label: 'Permissões do Android' },
  { id: 'terceiros', num: '05', label: 'Compartilhamento com Terceiros' },
  { id: 'seguranca', num: '06', label: 'Armazenamento e Retenção' },
  { id: 'criancas', num: '07', label: 'Crianças e Adolescentes' },
  { id: 'direitos', num: '08', label: 'Seus Direitos e Controles' },
  { id: 'internacional', num: '09', label: 'Transferência Internacional' },
  { id: 'contato', num: '10', label: 'Atualizações e Contato' },
];

export const SubSurfPrivacyPolicyPage: React.FC = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleCopyLink = async () => {
    try {
      const cleanUrl = window.location.href.split('#')[0];
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  };

  const seoTitle = 'Política de Privacidade – Sub Surf | Cobra Games Jr';
  const seoDescription =
    'Política de Privacidade oficial do aplicativo Android Sub Surf – Cobra Games Jr (com.cobragamesjr.subsurf), em conformidade com a LGPD, GDPR e Google Play.';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 font-sans antialiased flex flex-col">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/politica-privacidade-sub-surf"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: '/politica-privacidade-sub-surf',
              name: seoTitle,
              description: seoDescription,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              {
                name: 'Política de Privacidade – Sub Surf',
                path: '/politica-privacidade-sub-surf',
              },
            ]),
          ],
        }}
      />
      {/* Top Bar - Clean 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 print:hidden">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-base font-bold tracking-tight text-slate-900 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0"
          >
            COBRA GAMES JR
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-500" aria-label="Navegação do documento">
            <a href="#resumo" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Resumo</a>
            <a href="#dados" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Dados</a>
            <a href="#permissoes" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Permissões</a>
            <a href="#direitos" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Direitos</a>
            <a href="#contato" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Contato</a>
          </nav>

          <Link
            to="/"
            className="px-4 py-2 min-h-[40px] inline-flex items-center justify-center rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Voltar ao site
          </Link>
        </div>
      </header>

      {/* Editorial Document Header */}
      <section className="bg-white border-b border-slate-200 py-12 sm:py-14 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-4">
            <span>Cobra Games Jr</span>
            <span aria-hidden="true">·</span>
            <span>Versão v2.0.0</span>
            <span aria-hidden="true">·</span>
            <span>LGPD &amp; GDPR</span>
            <span aria-hidden="true">·</span>
            <span>Publicação: 16 de dezembro de 2026 · Atualização: 24 de dezembro de 2026</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.15] max-w-3xl text-balance mb-4">
            Política de Privacidade – Sub Surf – Cobra Games Jr
          </h1>

          <p className="text-base text-slate-600 leading-relaxed max-w-3xl mb-8">
            A Cobra Games Jr valoriza a transparência e a proteção dos seus dados pessoais. Esta Política de Privacidade descreve de forma clara quais informações são coletadas, como são utilizadas, armazenadas e protegidas, e quais são os seus direitos ao utilizar o aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">com.cobragamesjr.subsurf</code>), em conformidade com a Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018), o Regulamento Geral sobre a Proteção de Dados (GDPR) e as Políticas do Programa para Desenvolvedores do Google Play.
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-slate-200 py-4 gap-4 mb-6">
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Aplicativo</dt>
              <dd className="text-sm font-semibold text-slate-900">
                Sub Surf – Cobra Games Jr
                <div className="mt-1">
                  <code className="font-mono text-xs font-normal bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                    com.cobragamesjr.subsurf
                  </code>
                </div>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Desenvolvedor / Controlador</dt>
              <dd className="text-sm font-semibold text-slate-900">Cobra Games Jr</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Contato de Privacidade</dt>
              <dd className="text-sm font-semibold">
                <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 hover:underline break-all select-all">
                  suportecobragamesjr@gmail.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Versão e Atualização</dt>
              <dd className="text-sm font-semibold text-slate-900">v2.0.0 · 24 de dezembro de 2026</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4 text-slate-500" />}
              <span>{copied ? 'Link copiado' : 'Copiar link desta política'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>Imprimir ou salvar PDF</span>
            </button>
            <Link
              to="/subsurf/excluir-conta"
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 transition-colors"
            >
              Solicitar exclusão de conta
            </Link>
          </div>
        </div>
      </section>

      {/* Main Reading Canvas */}
      <div className="max-w-6xl w-full mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-12 items-start flex-1">
        <aside className="hidden lg:block sticky top-24 print:hidden" aria-label="Índice do documento">
          <p className="text-xs font-bold text-slate-900 pb-2.5 mb-3 border-b border-slate-200">
            Índice
          </p>
          <ul className="space-y-1.5 text-sm">
            {TOC_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="flex items-baseline gap-2 py-1 text-slate-500 hover:text-blue-900 transition-colors"
                >
                  <span className="font-mono text-xs tabular-nums text-slate-400">{item.num}</span>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <main className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 lg:p-12 max-w-[780px] w-full leading-relaxed">
          {/* Resumo Rápido */}
          <section id="resumo" className="bg-blue-50/70 border border-blue-100 rounded-lg p-6 mb-10 scroll-mt-24">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Resumo Rápido</h2>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700">
              <li>Você pode jogar sem login no Modo visitante, mantendo todo o progresso salvo apenas no seu dispositivo.</li>
              <li>Não vendemos seus dados pessoais nem coletamos dados bancários ou de cartão de crédito.</li>
              <li>Você pode gerenciar consentimentos ou solicitar a exclusão da sua conta diretamente em Configurações dentro do aplicativo.</li>
            </ul>
          </section>

          {/* 1. Identificação do Controlador */}
          <section id="controlador" className="space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">1. Identificação do Controlador</h2>
            <p className="max-w-[70ch]">
              O controlador responsável pelo tratamento dos dados do aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> é a <strong className="font-semibold text-slate-900">Cobra Games Jr</strong>.
            </p>
            <p className="max-w-[70ch]">
              Para dúvidas sobre privacidade, exercício de direitos de titulares de dados ou solicitações de pais/responsáveis legais, entre em contato pelo e-mail:{' '}
              <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 font-medium hover:underline break-all select-all">
                suportecobragamesjr@gmail.com
              </a>.
            </p>
          </section>

          {/* 2. Dados Coletados */}
          <section id="dados" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">2. Dados Coletados e Como Funcionam</h2>
            <p className="max-w-[70ch]">
              Coletamos apenas os dados estritamente necessários para operar o jogo, salvar seu progresso com segurança e oferecer recursos opcionais solicitados por você:
            </p>
            <ul className="list-disc pl-5 space-y-3 max-w-[68ch]">
              <li>
                <strong className="font-semibold text-slate-900">Progresso e preferências locais (Modo Visitante):</strong> moedas, chaves, recordes, distância percorrida, missões diárias, caça-palavras, pranchas, melhorias, apelido, idioma, país/região, preferências de áudio/gráficos, ano de nascimento e escolhas de consentimento são armazenados localmente no dispositivo via Android DataStore.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Conta Google e sincronização em nuvem (opcional):</strong> ao optar por entrar com sua conta Google (via Jetpack Credential Manager e Firebase Authentication), tratamos seu identificador único de usuário (UID), nome de exibição e e-mail para autenticar sua conta e sincronizar seu perfil, histórico de partidas, registro de recompensas resgatadas, histórico de migração visitante-para-Google, versão de dados (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">dataVersion</code>), identificador do último dispositivo sincronizado (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">lastSyncDeviceId</code>) e hash SHA-256 de integridade (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">integrityHash</code>) no Cloud Firestore.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Foto de perfil (opcional):</strong> caso escolha personalizar seu avatar com uma imagem, utilizamos exclusivamente o Seletor de Fotos nativo do Android (Photo Picker), sem solicitar permissão ampla de acesso à galeria ou arquivos. A imagem selecionada é salva localmente no armazenamento privado do aplicativo.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Notificações Push (opcional):</strong> se você ativar notificações e conceder a permissão do Android (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">POST_NOTIFICATIONS</code>), registramos o token do Firebase Cloud Messaging (FCM), identificador da instalação, versão do app, nível de API do Android e suas preferências por categoria de alerta para enviar avisos autorizados.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Compras no aplicativo (Google Play Billing):</strong> compras e restaurações de itens digitais são processadas integralmente pela Google Play Store. Recebemos apenas identificadores de pedido, tokens de compra e status da transação para entrega e restauração dos itens; não temos acesso a números de cartão ou dados financeiros.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Atribuição de instalação e sinais de publicidade:</strong> consultamos uma única vez a API Google Play Install Referrer para registrar a origem de instalação (parâmetros de campanha como <code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">utm_source</code> e <code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">utm_medium</code>) localmente. Quando recursos de anúncios estiverem ativos e conforme suas configurações, o aplicativo pode consultar o ID de Publicidade do Google Play (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">AD_ID</code>) e verificar a disponibilidade das APIs Android AdServices, respeitando sempre a opção &ldquo;Limitar rastreamento de anúncios&rdquo; do sistema e sua escolha de consentimento.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Desempenho técnico e conectividade:</strong> métricas locais de FPS, memória em uso, estado térmico do aparelho e status de conexão de rede são monitoradas no dispositivo para ajustar automaticamente o perfil gráfico 3D e verificar atualizações disponíveis.
              </li>
            </ul>
          </section>

          {/* 3. Finalidades do Tratamento */}
          <section id="finalidades" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">3. Finalidades do Tratamento</h2>
            <p className="max-w-[70ch]">Utilizamos as informações coletadas exclusivamente para:</p>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li>Fornecer a experiência de jogo 3D, salvar recordes, moedas, chaves, missões e personalizações de perfil;</li>
              <li>Sincronizar e restaurar o progresso entre dispositivos quando você conecta sua conta Google;</li>
              <li>Prevenir fraudes, corrupção de dados e resgates duplicados de recompensas por meio de validações de integridade;</li>
              <li>Validar e restaurar compras realizadas pela Google Play Store;</li>
              <li>Enviar notificações push de novidades, missões, eventos ou manutenção somente mediante sua autorização;</li>
              <li>Otimizar o desempenho gráfico, corrigir falhas e oferecer suporte técnico ao jogador;</li>
              <li>Cumprir obrigações legais, regulatórias e políticas da Google Play.</li>
            </ul>
          </section>

          {/* 4. Permissões do Android */}
          <section id="permissoes" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">4. Permissões do Android</h2>
            <p className="max-w-[70ch]">O aplicativo declara apenas permissões compatíveis com suas funcionalidades reais:</p>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">INTERNET</code> e <code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">ACCESS_NETWORK_STATE</code>:</strong> login Google, sincronização na nuvem, compras na Google Play, notificações e verificação de atualizações.
              </li>
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">POST_NOTIFICATIONS</code> (tempo de execução, opcional):</strong> envio de lembretes e alertas do jogo quando autorizado por você.
              </li>
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">VIBRATE</code>:</strong> feedback tátil durante corridas e interações (desativável nas Configurações).
              </li>
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">WAKE_LOCK</code>:</strong> estabilidade durante partidas e entrega confiável de mensagens FCM.
              </li>
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">com.android.vending.CHECK_LICENSE</code>:</strong> verificação de licença e integridade pela Google Play.
              </li>
              <li>
                <strong className="font-semibold text-slate-900"><code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">AD_ID</code> e <code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">ACCESS_ADSERVICES_*</code>:</strong> sinais de medição e publicidade em conformidade com o Google Play, sempre sujeitos ao seu consentimento e às limitações do Android.
              </li>
            </ul>
            <div className="p-4 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-900">
              O aplicativo NÃO solicita acesso à câmera, microfone, localização GPS, lista de contatos, SMS, chamadas telefônicas nem armazenamento amplo de mídia.
            </div>
          </section>

          {/* 5. Compartilhamento com Terceiros */}
          <section id="terceiros" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">5. Compartilhamento com Terceiros</h2>
            <p className="max-w-[70ch]">
              A Cobra Games Jr não vende, aluga nem comercializa dados pessoais de jogadores. Para operar os serviços de nuvem, distribuição e pagamento, podemos compartilhar dados estritamente necessários com:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li><strong className="font-semibold text-slate-900">Google LLC / Firebase</strong> (Firebase Authentication, Cloud Firestore e Firebase Cloud Messaging);</li>
              <li><strong className="font-semibold text-slate-900">Google LLC / Serviços do Google Play</strong> (Faturamento do Google Play, Referência de Instalação do Google Play e Atualização de Aplicativos do Google Play);</li>
              <li><strong className="font-semibold text-slate-900">Autoridades públicas ou judiciais</strong>, exclusivamente quando exigido por lei ou ordem judicial válida.</li>
            </ul>
          </section>

          {/* 6. Armazenamento, Segurança e Retenção */}
          <section id="seguranca" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">6. Armazenamento, Segurança e Retenção</h2>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li>Comunicação criptografada em trânsito via HTTPS/TLS (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">usesCleartextTraffic="false"</code>).</li>
              <li>Isolamento estrito por usuário (UID) nas regras de segurança do Cloud Firestore.</li>
              <li>Verificação de integridade de progresso por checksum SHA-256 e controle otimista de versão.</li>
              <li><strong className="font-semibold text-slate-900">Retenção:</strong> dados locais permanecem no dispositivo até você apagá-los ou desinstalar o app; dados na nuvem são mantidos enquanto sua conta estiver ativa ou até que você solicite a exclusão, ressalvados prazos legais de guarda.</li>
            </ul>
          </section>

          {/* 7. Privacidade de Crianças e Adolescentes */}
          <section id="criancas" className="pt-8 mt-8 border-t border-slate-200 space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">7. Privacidade de Crianças e Adolescentes</h2>
            <p className="max-w-[70ch]">
              Respeitamos o Art. 14 da LGPD, a COPPA e a Política para Famílias do Google Play. O aplicativo disponibiliza a declaração de ano de nascimento nas Configurações para adequar o tratamento de privacidade e consentimento. Não coletamos intencionalmente dados pessoais de crianças sem o consentimento dos pais ou responsáveis legais. Pais ou responsáveis podem solicitar remoção imediata por e-mail:{' '}
              <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 font-medium hover:underline break-all select-all">
                suportecobragamesjr@gmail.com
              </a>.
            </p>
          </section>

          {/* 8. Seus Direitos e Controles */}
          <section id="direitos" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">8. Seus Direitos e Controles no Aplicativo (LGPD e GDPR)</h2>
            <p className="max-w-[70ch]">
              Você pode exercer seus direitos de acesso, correção, portabilidade, revogação de consentimento e exclusão a qualquer momento:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li><strong className="font-semibold text-slate-900">Gerenciar ou retirar consentimento:</strong> Configurações &gt; Retirar Consentimento.</li>
              <li>
                <strong className="font-semibold text-slate-900">Excluir conta e dados:</strong> Configurações &gt; Excluir minha conta, pela{' '}
                <Link to="/subsurf/excluir-conta" className="text-blue-900 font-medium hover:underline">
                  página de exclusão de conta
                </Link>{' '}
                ou enviando solicitação para{' '}
                <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 font-medium hover:underline break-all select-all">
                  suportecobragamesjr@gmail.com
                </a>{' '}
                com seu ID de Jogador.
              </li>
              <li><strong className="font-semibold text-slate-900">Notificações:</strong> Configurações &gt; Notificações ou configurações do sistema Android.</li>
              <li><strong className="font-semibold text-slate-900">ID de Publicidade:</strong> Configurações do Android &gt; Google &gt; Anúncios.</li>
            </ul>
          </section>

          {/* 9. Transferência Internacional */}
          <section id="internacional" className="pt-8 mt-8 border-t border-slate-200 space-y-3 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">9. Transferência Internacional de Dados</h2>
            <p className="max-w-[70ch]">
              Quando você utiliza recursos conectados à nuvem (sincronização Google ou notificações push), seus dados podem ser processados em servidores seguros do Google/Firebase fora do seu país de residência, com salvaguardas contratuais e técnicas compatíveis com a LGPD e o GDPR.
            </p>
          </section>

          {/* 10. Atualizações e Contato */}
          <section id="contato" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">10. Atualizações desta Política e Contato</h2>
            <p className="max-w-[70ch]">
              Podemos atualizar esta Política de Privacidade periodicamente para refletir melhorias no jogo ou exigências legais. A data da última atualização estará sempre indicada no topo deste documento.
            </p>
            <SupportContactCard
              description="Contato oficial de privacidade e suporte do Cobra Games Jr e do aplicativo Sub Surf."
            />
          </section>
        </main>
      </div>

      <footer className="bg-white border-t border-slate-200 py-7 px-6 text-sm text-slate-500 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 Cobra Games Jr. Todos os direitos reservados.</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-slate-900 transition-colors">Início</Link>
            <Link to="/central-juridica" className="hover:text-slate-900 transition-colors">Central Jurídica</Link>
            <Link to="/politica-de-privacidade" className="hover:text-slate-900 transition-colors">Política Geral</Link>
            <Link to="/politica-de-cookies" className="hover:text-slate-900 transition-colors">Cookies</Link>
            <Link to="/termos-de-uso" className="hover:text-slate-900 transition-colors">Termos de Uso</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
