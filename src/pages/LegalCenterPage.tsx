import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  FileText,
  SlidersHorizontal,
  Trash2,
  Send,
  CheckCircle2,
  Copy,
  Check,
  ArrowLeft,
  ChevronRight,
  AlertCircle,
  Scale,
  Lock,
  Smartphone
} from 'lucide-react';
import {
  CORPORATE_IDENTIFICATION_BLOCK,
  CURRENT_LEGAL_BUNDLE_VERSION,
  LEGAL_CATEGORY_META,
  LEGAL_EFFECTIVE_DATE,
  LegalCategory,
  LegalConsentPreferences,
  LegalDocument,
  PrivacyRequestScope,
  PrivacyRequestType,
  formatIsoDatePtBr
} from '../data/legalDocuments';
import { CONSENT_UPDATED_EVENT, LegalService } from '../services/legalService';
import { SUPPORT_CONFIG } from '../lib/supportConfig';
import { SupportContactCard } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

const REQUEST_TYPE_OPTIONS: { value: PrivacyRequestType; label: string }[] = [
  { value: 'confirmacao_acesso', label: 'Confirmação e acesso aos dados (Art. 18, I e II)' },
  { value: 'exclusao', label: 'Exclusão / eliminação de dados pessoais (Art. 18, VI)' },
  { value: 'correcao', label: 'Correção de dados incompletos ou desatualizados (Art. 18, III)' },
  { value: 'anonimizacao_bloqueio', label: 'Anonimização ou bloqueio de dados (Art. 18, IV)' },
  { value: 'portabilidade', label: 'Portabilidade de dados (Art. 18, V)' },
  { value: 'revogacao_consentimento', label: 'Revogação de consentimento (Art. 18, IX)' },
  { value: 'informacao_compartilhamento', label: 'Informações sobre compartilhamento com terceiros (Art. 18, VII)' },
  { value: 'direitos_autorais', label: 'Notificação de direitos autorais / propriedade intelectual' },
  { value: 'outro', label: 'Outra solicitação jurídica ou de privacidade' }
];

const CATEGORY_ORDER: LegalCategory[] = [
  'privacidade_lgpd',
  'termos_regras',
  'seguranca_pi',
  'apps_moveis'
];

export function LegalCenterPage() {
  const [documents, setDocuments] = useState<LegalDocument[]>(LegalService.getDefaultDocuments());
  const [consent, setConsent] = useState<LegalConsentPreferences | null>(() => LegalService.getSavedConsent());

  // Terms acceptance state (NEVER pre-checked!)
  const [termsCheckbox, setTermsCheckbox] = useState(false);
  const [termsSaving, setTermsSaving] = useState(false);
  const [termsFeedback, setTermsFeedback] = useState<string | null>(null);

  // Local data clear state
  const [clearFeedback, setClearFeedback] = useState<string | null>(null);

  // LGPD DSAR form state (all checkboxes unchecked by default!)
  const [requestType, setRequestType] = useState<PrivacyRequestType>('confirmacao_acesso');
  const [scope, setScope] = useState<PrivacyRequestScope>('portal_web');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const [includeVisitorId, setIncludeVisitorId] = useState(false);
  const [requestConsent, setRequestConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [protocol, setProtocol] = useState<string | null>(null);
  const [copiedProtocol, setCopiedProtocol] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);

    let mounted = true;
    LegalService.getAllDocuments().then((docs) => {
      if (mounted) setDocuments(docs);
    });

    const handleConsentUpdate = () => {
      setConsent(LegalService.getSavedConsent());
    };
    window.addEventListener(CONSENT_UPDATED_EVENT, handleConsentUpdate);
    return () => {
      mounted = false;
      window.removeEventListener(CONSENT_UPDATED_EVENT, handleConsentUpdate);
    };
  }, []);

  const currentTermsVersion =
    documents.find((d) => d.slug === 'termos-de-uso')?.version || CURRENT_LEGAL_BUNDLE_VERSION;
  const currentPrivacyVersion =
    documents.find((d) => d.slug === 'politica-de-privacidade')?.version || CURRENT_LEGAL_BUNDLE_VERSION;
  const currentCookiesVersion =
    documents.find((d) => d.slug === 'politica-de-cookies')?.version || CURRENT_LEGAL_BUNDLE_VERSION;

  const hasAcceptedCurrentTerms = Boolean(
    consent?.termsAccepted && consent.termsVersion === currentTermsVersion
  );

  const handleRecordTermsAcceptance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsCheckbox) return;
    setTermsSaving(true);
    setTermsFeedback(null);
    try {
      const updated = await LegalService.saveConsentPreferences({
        analytics: consent?.analytics === true,
        marketing: consent?.marketing === true,
        termsAccepted: true,
        termsVersion: currentTermsVersion,
        privacyVersion: currentPrivacyVersion,
        cookiesVersion: currentCookiesVersion,
        source: 'legal_center'
      });
      setConsent(updated);
      setTermsCheckbox(false);
      setTermsFeedback(
        `Aceite registrado para Termos v${currentTermsVersion} e Privacidade v${currentPrivacyVersion} em ${new Date(updated.updatedAt).toLocaleString('pt-BR')}.`
      );
    } finally {
      setTermsSaving(false);
    }
  };

  const handleClearLocalData = () => {
    const { clearedKeys } = LegalService.clearLocalVisitorData();
    if (clearedKeys.length === 0) {
      setClearFeedback('Nenhum identificador de visita ou dado local de jogo foi encontrado neste navegador.');
    } else {
      setClearFeedback(
        `Removidos ${clearedKeys.length} registro(s) local(is) deste navegador (${clearedKeys.join(', ')}). Suas preferências de privacidade foram preservadas.`
      );
    }
  };

  const handleSubmitPrivacyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setProtocol(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Informe seu nome completo.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Informe um endereço de e-mail válido para retorno.');
      return;
    }
    if (!details.trim() || details.trim().length < 10) {
      setFormError('Descreva sua solicitação com pelo menos 10 caracteres.');
      return;
    }
    if (!requestConsent) {
      setFormError('Marque a confirmação de ciência para registrar sua solicitação.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await LegalService.submitPrivacyRequest({
        type: requestType,
        scope,
        fullName,
        email,
        details,
        includeVisitorId
      });
      setProtocol(res.protocol);
      setFullName('');
      setEmail('');
      setDetails('');
      setIncludeVisitorId(false);
      setRequestConsent(false);
    } catch {
      setFormError(
        `Não foi possível enviar pelo formulário neste momento. Você pode enviar sua solicitação diretamente para ${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyProtocol = async () => {
    if (!protocol) return;
    try {
      await navigator.clipboard.writeText(protocol);
      setCopiedProtocol(true);
      setTimeout(() => setCopiedProtocol(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const getCategoryIcon = (cat: LegalCategory) => {
    switch (cat) {
      case 'privacidade_lgpd':
        return <ShieldCheck className="w-5 h-5 text-blue-700" />;
      case 'termos_regras':
        return <Scale className="w-5 h-5 text-blue-700" />;
      case 'seguranca_pi':
        return <Lock className="w-5 h-5 text-blue-700" />;
      case 'apps_moveis':
        return <Smartphone className="w-5 h-5 text-blue-700" />;
    }
  };

  const seoTitle = 'Central Jurídica, LGPD e Privacidade | Cobra Games Jr';
  const seoDescription =
    'Consulte a Política de Privacidade, Termos de Uso, Política de Cookies, Regras dos Jogos e o canal LGPD do portal Cobra Games Jr.';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/central-juridica"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: '/central-juridica',
              name: seoTitle,
              description: seoDescription,
              type: 'CollectionPage',
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
            ]),
          ],
        }}
      />
      {/* Topbar — 3-Zone Institutional Header */}
      <header className="sticky top-0 z-40 bg-blue-900 text-white border-b border-blue-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-blue-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">COBRA GAMES JR</span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-blue-100">
            <a href="#documentos" className="hover:text-white transition-colors">
              Documentos
            </a>
            <a href="#controle-privacidade" className="hover:text-white transition-colors">
              Preferências e Aceite
            </a>
            <a href="#canal-lgpd" className="hover:text-white transition-colors">
              Canal LGPD
            </a>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => LegalService.openPrivacyPreferences()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Preferências de Cookies</span>
            <span className="sm:hidden">Cookies</span>
          </button>
        </div>
      </header>

      {/* Hero Editorial Band */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700 mb-3">
            Transparência, Conformidade e Proteção de Dados
          </p>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 max-w-3xl [text-wrap:balance]">
            Central Jurídica e de Privacidade
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-3xl leading-relaxed">
            Consulte todas as políticas, termos e regras vigentes do portal{' '}
            <span className="font-semibold text-slate-800">COBRA GAMES JR</span>, gerencie suas
            preferências de privacidade e exerça seus direitos como titular de dados nos termos da
            LGPD (Lei nº 13.709/2018) e do Marco Civil da Internet (Lei nº 12.965/2014).
          </p>

          <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Site Oficial
              </span>
              <span className="font-semibold text-slate-900">
                {CORPORATE_IDENTIFICATION_BLOCK.officialSite}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Pacote Jurídico Vigente
              </span>
              <span className="font-semibold text-slate-900">
                Versão {CURRENT_LEGAL_BUNDLE_VERSION} · Atualizado em {LEGAL_EFFECTIVE_DATE}
              </span>
            </div>
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Atendimento de Privacidade
              </span>
              <a
                href={`mailto:${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}`}
                className="font-semibold text-blue-700 hover:underline"
              >
                {CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}
              </a>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        {/* 1. Directory of All Legal Documents */}
        <section id="documentos" className="scroll-mt-24">
          <div className="mb-8">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Documentos Jurídicos e Políticas Publicadas
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Todos os documentos exibem versão, data de publicação, data de atualização e mantêm
              histórico imutável de revisões anteriores.
            </p>
          </div>

          <div className="space-y-10">
            {CATEGORY_ORDER.map((category) => {
              const catDocs = documents.filter((d) => d.category === category);
              const meta = LEGAL_CATEGORY_META[category];
              if (catDocs.length === 0) return null;

              return (
                <div key={category}>
                  <div className="flex items-start gap-3 mb-4 pb-3 border-b border-slate-200">
                    <div className="mt-0.5 shrink-0">{getCategoryIcon(category)}</div>
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">{meta.label}</h3>
                      <p className="text-sm text-slate-600">{meta.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {catDocs.map((doc) => (
                      <Link
                        key={doc.slug}
                        to={doc.routePath}
                        className="group bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 flex flex-col justify-between transition-all hover:shadow-sm"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-semibold mb-2">
                            <span className="uppercase tracking-wider text-blue-700">
                              Versão {doc.version}
                            </span>
                            <span>Atualizado em {formatIsoDatePtBr(doc.updatedAt)}</span>
                          </div>
                          <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors flex items-center justify-between gap-2">
                            <span>{doc.title}</span>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </h4>
                          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                            {doc.summary}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FileText className="w-3.5 h-3.5" />
                            Publicado em {formatIsoDatePtBr(doc.publishedAt)}
                          </span>
                          <span className="font-bold text-blue-700">Ler documento</span>
                        </div>
                      </Link>
                    ))}

                    {category === 'apps_moveis' && (
                      <Link
                        to="/subsurf/excluir-conta"
                        className="group bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 flex flex-col justify-between transition-all hover:shadow-sm"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-semibold mb-2">
                            <span className="uppercase tracking-wider text-blue-700">
                              Versão 2.0.0
                            </span>
                            <span>Atualizado em {LEGAL_EFFECTIVE_DATE}</span>
                          </div>
                          <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors flex items-center justify-between gap-2">
                            <span>Exclusão de Conta e Dados — Aplicativo Sub Surf</span>
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </h4>
                          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                            Canal oficial exigido pela Google Play para solicitar a exclusão da conta
                            Google vinculada e dos dados associados ao jogo Android Sub Surf.
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                          <span>com.cobragamesjr.subsurf</span>
                          <span className="font-bold text-blue-700">Solicitar exclusão</span>
                        </div>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Privacy Controls, Terms Acceptance & Local Data Cleanup */}
        <section id="controle-privacidade" className="scroll-mt-24">
          <div className="mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Controle de Consentimento e Preferências do Usuário
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Gerencie cookies, registre seu aceite formal dos Termos vigentes ou remova dados
              armazenados localmente neste navegador.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cookie Preferences Status Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                  Preferências de Cookies
                </h3>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <dt className="text-slate-600">Estritamente necessários</dt>
                    <dd className="font-bold text-emerald-700">Sempre ativo</dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <dt className="text-slate-600">Medição / Analytics</dt>
                    <dd
                      className={`font-bold ${
                        consent?.analytics ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {consent?.analytics ? 'Autorizado' : 'Desativado'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <dt className="text-slate-600">Publicidade / Marketing</dt>
                    <dd
                      className={`font-bold ${
                        consent?.marketing ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {consent?.marketing ? 'Autorizado' : 'Desativado'}
                    </dd>
                  </div>
                  <div className="pt-1 text-xs text-slate-500">
                    {consent?.updatedAt
                      ? `Última escolha salva em ${new Date(consent.updatedAt).toLocaleString('pt-BR')}.`
                      : 'Nenhuma autorização opcional concedida (padrão seguro: apenas essenciais).'}
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => LegalService.openPrivacyPreferences()}
                className="mt-5 w-full min-h-[44px] px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                Alterar Preferências de Cookies
              </button>
            </div>

            {/* Terms Acceptance Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-700" />
                  Aceite dos Termos de Uso
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Versão vigente: <strong className="text-slate-900">v{currentTermsVersion}</strong>{' '}
                  (Privacidade v{currentPrivacyVersion}).
                </p>

                {hasAcceptedCurrentTerms ? (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 leading-relaxed">
                    <p className="font-bold">Aceite registrado para a versão vigente</p>
                    <p className="mt-1">
                      Versão aceita: v{consent?.termsVersion} em{' '}
                      {consent?.updatedAt
                        ? new Date(consent.updatedAt).toLocaleString('pt-BR')
                        : 'data registrada'}
                      .
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleRecordTermsAcceptance} className="space-y-3">
                    <label className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer">
                      <input
                        type="checkbox"
                        checked={termsCheckbox}
                        onChange={(e) => setTermsCheckbox(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                      />
                      <span>
                        Declaro que li e concordo com os{' '}
                        <Link to="/termos-de-uso" className="text-blue-700 underline font-semibold">
                          Termos de Uso (v{currentTermsVersion})
                        </Link>{' '}
                        e com a{' '}
                        <Link
                          to="/politica-de-privacidade"
                          className="text-blue-700 underline font-semibold"
                        >
                          Política de Privacidade (v{currentPrivacyVersion})
                        </Link>
                        .
                      </span>
                    </label>
                    <button
                      type="submit"
                      disabled={!termsCheckbox || termsSaving}
                      className="w-full min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      {termsSaving ? 'Registrando aceite...' : 'Registrar Aceite desta Versão'}
                    </button>
                  </form>
                )}

                {termsFeedback && (
                  <p className="mt-3 text-xs text-emerald-700 font-medium">{termsFeedback}</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                O registro salva a versão aceita e a data/hora sem exigir cadastro pessoal.
              </div>
            </div>

            {/* Local Browser Data Cleanup Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-blue-700" />
                  Dados Locais deste Navegador
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Apague imediatamente do seu dispositivo os identificadores locais de visita
                  (<code>cg_visitor_id</code>, <code>cg_session_id</code>), recordes locais e
                  preferências de exibição dos jogos.
                </p>

                {clearFeedback && (
                  <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                    {clearFeedback}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClearLocalData}
                className="mt-5 w-full min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                Limpar Dados Locais Agora
              </button>
            </div>
          </div>
        </section>

        {/* 3. LGPD Data Subject Request Form */}
        <section
          id="canal-lgpd"
          className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
        >
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700 mb-2">
              Atendimento ao Titular de Dados — LGPD (Art. 18)
            </p>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Solicitar Acesso, Correção, Exclusão ou Revogação de Dados
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Preencha o formulário abaixo para registrar uma solicitação formal com número de
              protocolo. Cada pedido é analisado manualmente pela administração em até 15 dias
              corridos, sem exclusão automática sem verificação de titularidade.
            </p>
          </div>

          {protocol ? (
            <div className="mt-6 p-6 bg-emerald-50 border border-emerald-200 rounded-xl max-w-3xl">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-3 flex-1">
                  <h3 className="text-lg font-extrabold text-emerald-950">
                    Solicitação registrada com sucesso
                  </h3>
                  <p className="text-sm text-emerald-900 leading-relaxed">
                    Guarde o número de protocolo abaixo para acompanhamento. Nossa equipe analisará
                    seu pedido e responderá ao e-mail informado.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <code className="px-4 py-2 bg-white border border-emerald-300 rounded-lg font-mono font-bold text-emerald-950 text-base">
                      {protocol}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyProtocol}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      {copiedProtocol ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedProtocol ? 'Protocolo copiado' : 'Copiar protocolo'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProtocol(null)}
                    className="text-xs font-bold text-emerald-800 underline cursor-pointer"
                  >
                    Registrar outra solicitação
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitPrivacyRequest}
              className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Tipo de solicitação *
                </label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as PrivacyRequestType)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {REQUEST_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Onde os dados se aplicam *
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as PrivacyRequestScope)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="portal_web">Portal Web (cobra-games-jr.vercel.app)</option>
                  <option value="sub_surf_app">Aplicativo Android Sub Surf</option>
                  <option value="ambos">Portal Web e Aplicativo Sub Surf</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  E-mail para resposta *
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Detalhes da solicitação *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Informe qual dado deseja consultar, corrigir ou excluir e qualquer contexto que ajude a localizar o registro (ex.: e-mail usado no formulário de contato ou conta Google do Sub Surf)."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                />
              </div>

              <div className="md:col-span-2 space-y-3">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeVisitorId}
                    onChange={(e) => setIncludeVisitorId(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                  />
                  <span>
                    Opcional: anexar o identificador aleatório local deste navegador (
                    <code>cg_visitor_id</code>, se existente) para auxiliar na localização de
                    registros de telemetria.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={requestConsent}
                    onChange={(e) => setRequestConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                  />
                  <span>
                    Confirmo que sou o titular dos dados (ou seu representante legal) e autorizo o
                    tratamento das informações preenchidas acima exclusivamente para analisar e
                    responder a esta solicitação, conforme a{' '}
                    <Link
                      to="/politica-de-privacidade"
                      className="text-blue-700 underline font-semibold"
                    >
                      Política de Privacidade
                    </Link>
                    . *
                  </span>
                </label>
              </div>

              {formError && (
                <div className="md:col-span-2 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-500">
                  Canal alternativo por e-mail:{' '}
                  <a
                    href={`mailto:${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}`}
                    className="text-blue-700 font-semibold hover:underline"
                  >
                    {CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}
                  </a>
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Registrando...' : 'Enviar Solicitação LGPD'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Official Dark-Theme Support Card */}
        <SupportContactCard
          title={SUPPORT_CONFIG.name}
          description="Atendimento aos usuários e visitantes da plataforma para dúvidas de privacidade, Termos de Uso, problemas técnicos ou denúncias."
          showTopics
        />

        {/* Corporate Identification Notice */}
        <section className="bg-slate-100 border border-slate-200 rounded-xl p-6 text-xs text-slate-600 leading-relaxed">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            Identificação do Controlador e Dados Institucionais
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <p>
              <strong className="text-slate-800">Marca:</strong> {CORPORATE_IDENTIFICATION_BLOCK.brand}
            </p>
            <p>
              <strong className="text-slate-800">Razão Social:</strong>{' '}
              {CORPORATE_IDENTIFICATION_BLOCK.legalEntityName}
            </p>
            <p>
              <strong className="text-slate-800">CNPJ / CPF:</strong>{' '}
              {CORPORATE_IDENTIFICATION_BLOCK.taxId}
            </p>
            <p>
              <strong className="text-slate-800">Endereço:</strong>{' '}
              {CORPORATE_IDENTIFICATION_BLOCK.address}
            </p>
            <p>
              <strong className="text-slate-800">Encarregado (DPO):</strong>{' '}
              {CORPORATE_IDENTIFICATION_BLOCK.dpoName}
            </p>
            <p>
              <strong className="text-slate-800">E-mail de Suporte e Privacidade:</strong>{' '}
              <a href={SUPPORT_CONFIG.mailto} className="text-blue-700 font-semibold hover:underline break-all">
                {SUPPORT_CONFIG.email}
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} COBRA GAMES JR · Todos os direitos reservados.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="hover:text-blue-700 font-semibold">
              Voltar ao Portal
            </Link>
            <Link to="/contato" className="hover:text-blue-700 font-semibold">
              Contato
            </Link>
            <Link to="/ajuda" className="hover:text-blue-700 font-semibold">
              Ajuda
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-blue-700 font-semibold">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-blue-700 font-semibold">
              Termos de Uso
            </Link>
            <Link to="/politica-de-cookies" className="hover:text-blue-700 font-semibold">
              Cookies
            </Link>
            <button
              type="button"
              onClick={() => LegalService.openPrivacyPreferences()}
              className="hover:text-blue-700 font-semibold cursor-pointer"
            >
              Preferências de Privacidade
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
