import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Trash2,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowLeft,
  Copy,
  Check,
  Lock,
  Gamepad2,
  Search,
  Sparkles,
  Moon,
} from 'lucide-react';
import { AccountDeletionService, DeletionVerificationStatus, DeletionRequestStatusCode, getStatusLabelPtBr, getVerificationLabelPtBr } from '../services/accountDeletionService';
import { SupportContactCard, CopyableSupportEmail } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildAbsoluteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

const PAGE_CANONICAL_PATH = '/excluir-conta-raposa-lunar';
const PAGE_PUBLIC_URL = 'https://www.cobragamesjr.com.br/excluir-conta-raposa-lunar';
const PAGE_TITLE = 'Exclusão de Conta e Dados — Raposa Lunar | Cobra Games JR';
const PAGE_DESCRIPTION =
  'Página pública e permanente da Cobra Games JR para solicitação de exclusão de conta e dados pessoais do aplicativo Android Raposa Lunar, em conformidade com a LGPD e o Google Play.';

export const RaposaLunarDeleteAccountPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [playerUid, setPlayerUid] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [confirmedPermanentDeletion, setConfirmedPermanentDeletion] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedProtocol, setSubmittedProtocol] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Status lookup state
  const [lookupProtocolInput, setLookupProtocolInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    protocol: string;
    status: DeletionRequestStatusCode;
    verificationStatus: DeletionVerificationStatus;
    slaDays: number;
    statusMessage: string;
  } | null>(null);
  const [lookupError, setLookupError] = useState('');

  const [copiedProtocol, setCopiedProtocol] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage('Informe seu nome completo ou nome de usuário.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Informe um e-mail válido cadastrado na conta do Raposa Lunar.');
      return;
    }
    if (!confirmedPermanentDeletion) {
      setErrorMessage('Você deve confirmar que deseja excluir permanentemente sua conta e dados.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const result = await AccountDeletionService.submitRaposaLunarDeletionRequest({
        fullName: trimmedName,
        email: trimmedEmail,
        playerUid: playerUid.trim(),
        additionalNotes: additionalNotes.trim(),
        confirmedPermanentDeletion: true,
      });

      setSubmittedProtocol(result.protocol);
      setSuccessMessage(
        `Solicitação de exclusão registrada com sucesso sob o protocolo ${result.protocol}. Siga as orientações abaixo para verificação de identidade.`
      );
      setFullName('');
      setEmail('');
      setPlayerUid('');
      setAdditionalNotes('');
      setConfirmedPermanentDeletion(false);
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Não foi possível registrar a solicitação. Tente novamente em instantes ou envie um e-mail para suportecobragamesjr@gmail.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const queryCode = lookupProtocolInput.trim().toUpperCase();
    if (!queryCode) {
      setLookupError('Digite o código do protocolo (ex.: RL-DEL-20261225-ABC123).');
      return;
    }
    setLookupError('');
    setLookupLoading(true);
    setLookupResult(null);

    try {
      const found = await AccountDeletionService.lookupDeletionRequestStatus(queryCode);
      if (!found) {
        setLookupError('Nenhum protocolo encontrado com este código. Verifique se digitou corretamente.');
      } else {
        setLookupResult({
          protocol: found.protocol,
          status: found.status,
          verificationStatus: found.verificationStatus,
          slaDays: found.slaDays || 30,
          statusMessage: found.statusMessage,
        });
      }
    } catch (err: any) {
      setLookupError(err?.message || 'Erro ao consultar status do protocolo.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCopyProtocol = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedProtocol(true);
      window.setTimeout(() => setCopiedProtocol(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans antialiased flex flex-col selection:bg-purple-600 selection:text-white">
      <SeoHead
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        canonicalPath={PAGE_CANONICAL_PATH}
        keywords={[
          'Exclusão de conta Raposa Lunar',
          'Deletar dados Raposa Lunar',
          'Cobra Games JR excluir conta Android',
          'com.cobragamesjr.raposalunar',
          'LGPD Google Play exclusão de dados',
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: PAGE_CANONICAL_PATH,
              name: PAGE_TITLE,
              description: PAGE_DESCRIPTION,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              { name: 'Exclusão de Conta — Raposa Lunar', path: PAGE_CANONICAL_PATH },
            ]),
            {
              '@type': 'MobileApplication',
              '@id': `${buildAbsoluteUrl(PAGE_CANONICAL_PATH)}#app`,
              name: 'Raposa Lunar',
              operatingSystem: 'Android',
              applicationCategory: 'GameApplication',
              inLanguage: 'pt-BR',
              publisher: { '@id': `${buildAbsoluteUrl('/')}#organization` },
              url: buildAbsoluteUrl(PAGE_CANONICAL_PATH),
            },
          ],
        }}
      />

      {/* Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-purple-500/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-white font-black text-base sm:text-lg tracking-tight hover:text-purple-300 transition-colors shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-purple-900/40">
              <Gamepad2 className="w-4 h-4 text-white" />
            </span>
            <span>COBRA GAMES JR</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a href="#solicitar" className="hover:text-white transition-colors">Solicitar Exclusão</a>
            <a href="#acompanhar" className="hover:text-white transition-colors">Acompanhar Protocolo</a>
            <a href="#dados-excluidos" className="hover:text-white transition-colors">Dados Excluídos</a>
            <a href="#prazo" className="hover:text-white transition-colors">Prazo e Suporte</a>
          </nav>

          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-slate-200 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao site</span>
          </Link>
        </div>
      </header>

      {/* Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-purple-950/40 via-slate-950 to-slate-950 py-12 sm:py-20 px-4 sm:px-6 border-b border-slate-800/80">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-purple-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-10 right-10 w-[300px] h-[300px] bg-blue-600/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Página Oficial de Exclusão de Conta — Android</span>
          </div>

          <div
            aria-label="Emblema oficial Raposa Lunar"
            className="w-24 h-24 sm:w-28 sm:h-28 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-purple-900/80 via-indigo-950 to-slate-900 border border-purple-500/40 shadow-2xl shadow-purple-950/50 flex items-center justify-center overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(168,85,247,0.35),transparent_65%)] pointer-events-none" />
            <div className="relative flex flex-col items-center justify-center gap-1">
              <Moon className="w-10 h-10 sm:w-11 sm:h-11 text-purple-300 drop-shadow-[0_0_12px_rgba(192,132,252,0.55)]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-300">
                Lunar
              </span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4 text-balance">
            Solicitação de Exclusão de Conta e Dados — <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-sky-400">Raposa Lunar</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed mb-8">
            Em conformidade com a LGPD e as políticas do Google Play, disponibilizamos este canal permanente e seguro para solicitar a exclusão permanente da sua conta e de todos os dados pessoais associados ao aplicativo <strong className="text-white">Raposa Lunar</strong>, desenvolvido pela <strong className="text-white">Cobra Games JR</strong>.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-slate-400">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Acesso público sem login</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <Lock className="w-4 h-4 text-purple-400" />
              <span>Verificação de identidade segura</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
              <Clock className="w-4 h-4 text-sky-400" />
              <span>Prazo operacional de até 30 dias</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-16 flex-1 w-full">
        {/* Identification Summary Box */}
        <section className="bg-slate-900/80 border border-purple-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md shadow-xl">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-400"></span>
            <span>1. Identificação do Aplicativo e Desenvolvedora</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
              <div className="text-xs text-slate-400 font-semibold mb-1">Nome do Aplicativo</div>
              <div className="font-bold text-white text-base">Raposa Lunar</div>
              <div className="text-xs font-mono text-purple-300 mt-0.5">Android (Google Play)</div>
            </div>
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
              <div className="text-xs text-slate-400 font-semibold mb-1">Desenvolvedora</div>
              <div className="font-bold text-white text-base">Cobra Games JR</div>
              <div className="text-xs text-slate-400 mt-0.5">Editora Brasileira de Jogos</div>
            </div>
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
              <div className="text-xs text-slate-400 font-semibold mb-1">E-mail de Suporte</div>
              <div className="font-bold text-cyan-300 text-sm break-all font-mono">suportecobragamesjr@gmail.com</div>
            </div>
          </div>
        </section>

        {/* 2. Formulário de Solicitação */}
        <section id="solicitar" className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl scroll-mt-24">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 text-purple-300 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black text-white">2. Solicitar Exclusão da Minha Conta</h2>
              <p className="text-sm text-slate-400 mt-2">
                Preencha os campos abaixo para iniciar sua solicitação. Após o envio, nossa equipe administrativa realizará a verificação da titularidade antes de executar a exclusão definitiva nos servidores.
              </p>
            </div>

            {successMessage ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 text-center space-y-4 animate-in fade-in duration-300">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-emerald-300">Solicitação Registrada com Sucesso</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{successMessage}</p>

                {submittedProtocol && (
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400 font-semibold text-left">Código do seu Protocolo:</div>
                      <div className="font-mono text-base font-black text-purple-300 tracking-wider text-left">{submittedProtocol}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyProtocol(submittedProtocol)}
                      className="px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedProtocol ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedProtocol ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                )}

                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl text-xs text-amber-200 text-left">
                  <strong className="font-bold">Aviso importante:</strong> Conforme nossa política de segurança e as exigências do Google Play, <span className="underline">não exibimos confirmação de exclusão concluída</span> antes que a verificação de identidade e a remoção física dos dados sejam efetivamente processadas (prazo operacional de até 30 dias).
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSuccessMessage('');
                    setSubmittedProtocol(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Enviar nova solicitação
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="raposa-name" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Nome completo ou nome de usuário *
                  </label>
                  <input
                    id="raposa-name"
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex.: Maria da Silva"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label htmlFor="raposa-email" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    E-mail cadastrado na conta do Raposa Lunar *
                  </label>
                  <input
                    id="raposa-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemplo@gmail.com"
                    autoComplete="email"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Usado pela nossa equipe para localizar sua conta e verificar a titularidade com segurança.
                  </p>
                </div>

                <div>
                  <label htmlFor="raposa-uid" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    ID de Jogador ou UID do Aplicativo (opcional)
                  </label>
                  <input
                    id="raposa-uid"
                    type="text"
                    maxLength={128}
                    value={playerUid}
                    onChange={(e) => setPlayerUid(e.target.value)}
                    placeholder="Ex.: UID exibido nas Configurações do jogo"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label htmlFor="raposa-notes" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Observações adicionais (opcional)
                  </label>
                  <textarea
                    id="raposa-notes"
                    rows={3}
                    maxLength={1000}
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Informe detalhes adicionais que auxiliem na localização da sua conta (ex.: data aproximada de criação)."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div className="bg-slate-950/80 border border-purple-500/30 p-4 rounded-2xl">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={confirmedPermanentDeletion}
                      onChange={(e) => setConfirmedPermanentDeletion(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-slate-600 bg-slate-900 text-purple-600 focus:ring-purple-500 shrink-0"
                    />
                    <span className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                      Confirmo que desejo excluir permanentemente minha conta e todos os dados associados ao aplicativo <strong className="text-white">Raposa Lunar</strong>, ciente de que esta ação é definitiva e irreversível após a verificação de identidade.
                    </span>
                  </label>
                </div>

                {errorMessage && (
                  <div className="bg-red-500/10 border border-red-500/30 p-3.5 rounded-xl text-xs sm:text-sm text-red-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 text-white rounded-xl py-4 font-black text-base shadow-xl shadow-purple-950/50 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>{submitting ? 'Registrando Solicitação...' : 'Solicitar exclusão da minha conta'}</span>
                </button>
              </form>
            )}

            <div className="mt-8 pt-6 border-t border-slate-800 text-center text-xs text-slate-400">
              Ou, se preferir, envie sua solicitação diretamente para o nosso e-mail oficial de suporte:{' '}
              <a href="mailto:suportecobragamesjr@gmail.com" className="text-cyan-300 font-mono hover:underline font-semibold block mt-1">
                suportecobragamesjr@gmail.com
              </a>
            </div>
          </div>
        </section>

        {/* 3. Acompanhar Status do Protocolo */}
        <section id="acompanhar" className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl scroll-mt-24">
          <div className="max-w-xl mx-auto text-center space-y-4">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-sky-400 flex items-center justify-center mx-auto">
              <Search className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white">Consultar Andamento do Protocolo</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Já possui um código de protocolo? Digite-o abaixo para verificar o status atual da sua solicitação sem necessidade de login.
            </p>

            <form onSubmit={handleLookupStatus} className="flex flex-col sm:flex-row gap-2 pt-2">
              <input
                type="text"
                value={lookupProtocolInput}
                onChange={(e) => setLookupProtocolInput(e.target.value)}
                placeholder="Ex.: RL-DEL-20261225-A7K2B9"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer shrink-0"
              >
                {lookupLoading ? 'Consultando...' : 'Consultar'}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-red-400 font-semibold pt-1">{lookupError}</p>
            )}

            {lookupResult && (
              <div className="bg-slate-950 border border-purple-500/40 rounded-2xl p-5 text-left space-y-3 mt-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <span className="font-mono text-xs text-purple-300 font-bold">{lookupResult.protocol}</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-bold">
                    {getStatusLabelPtBr(lookupResult.status)}
                  </span>
                </div>
                <div className="text-xs space-y-1.5 text-slate-300">
                  <div><strong className="text-slate-400">Verificação de Identidade:</strong> {getVerificationLabelPtBr(lookupResult.verificationStatus)}</div>
                  <div><strong className="text-slate-400">Prazo Operacional (SLA):</strong> {lookupResult.slaDays} dias</div>
                  <div className="pt-2 text-slate-200 bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <strong className="text-purple-300 block mb-1">Status Atual:</strong>
                    {lookupResult.statusMessage}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. Dados que serão excluídos */}
        <section id="dados-excluidos" className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl scroll-mt-24">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400"></span>
            <span>3. Dados que Serão Excluídos</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed mb-6">
            Após a confirmação da solicitação e a verificação bem-sucedida da identidade do titular, excluiremos permanentemente, quando existentes:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-300">
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Conta e perfil de usuário no Raposa Lunar.</span>
            </li>
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Nome, apelido e e-mail associados à conta.</span>
            </li>
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Identificadores de autenticação vinculados (Firebase Auth).</span>
            </li>
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Progresso e pontuação sincronizados na nuvem (Firestore).</span>
            </li>
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Moedas, estrelas, recompensas e informações de jogo vinculadas.</span>
            </li>
            <li className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-1" />
              <span>Preferências e configurações pessoais armazenadas na nuvem.</span>
            </li>
          </ul>
          <p className="text-xs text-slate-400 mt-4 leading-relaxed">
            A exclusão abrange Firebase Authentication, Cloud Firestore, backups associados e demais serviços utilizados pelo aplicativo, conforme aplicável.
          </p>
        </section>

        {/* 5. Dados que poderão ser mantidos */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>4. Dados que Poderão ser Mantidos (Obrigações Legais)</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            Somente poderemos manter dados cuja conservação seja estritamente exigida por obrigação legal ou regulatória (como registros fiscais de compras no Google Play ou obrigações do Marco Civil da Internet), pelo período legalmente necessário.
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Esses dados permanecerão protegidos em ambiente seguro, sem utilização para outras finalidades, e serão eliminados automaticamente após o término da obrigação de retenção.
          </p>
        </section>

        {/* 6. Prazo de Exclusão */}
        <section id="prazo" className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl scroll-mt-24">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
            <span>5. Prazo Operacional de Exclusão</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Estabelecemos o prazo operacional de até <strong className="text-white">30 dias corridos</strong> para concluir a exclusão de todos os dados após a validação e verificação da solicitação, ressalvadas as obrigações legais de retenção.
          </p>
        </section>

        {/* Support Card */}
        <section className="pt-4">
          <SupportContactCard
            title="Suporte Oficial — Raposa Lunar & Cobra Games JR"
            description="Em caso de dúvidas sobre a exclusão da sua conta ou sobre as práticas de privacidade do Raposa Lunar, entre em contato diretamente com nossa equipe."
            showTopics={true}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 py-8 px-4 sm:px-6 text-sm text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>© 2026 COBRA GAMES JR. Todos os direitos reservados.</div>
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link to="/" className="hover:text-purple-300 transition-colors">Início</Link>
            <Link to="/privacidade-raposa-lunar" className="hover:text-purple-300 transition-colors">Privacidade – Raposa Lunar</Link>
            <Link to="/termos-de-servico-raposa-lunar" className="hover:text-purple-300 transition-colors">Termos – Raposa Lunar</Link>
            <Link to="/central-juridica" className="hover:text-purple-300 transition-colors">Central Jurídica</Link>
            <Link to="/contato" className="hover:text-purple-300 transition-colors">Contato</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};
