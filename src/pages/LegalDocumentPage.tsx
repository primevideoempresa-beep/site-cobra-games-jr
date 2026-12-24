import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Share2,
  Check,
  Clock,
  SlidersHorizontal,
  History,
  CheckCircle2,
  ChevronRight,
  Info,
  AlertTriangle
} from 'lucide-react';
import {
  DEFAULT_LEGAL_DOCUMENTS,
  LegalDocument,
  LegalDocumentVersion,
  formatIsoDatePtBr,
  resolveLegalSlug
} from '../data/legalDocuments';
import { CONSENT_UPDATED_EVENT, LegalService } from '../services/legalService';
import { SUPPORT_CONFIG, normalizePublicSupportEmail } from '../lib/supportConfig';
import { SupportContactCard } from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  truncateSeoText,
} from '../lib/seo';

interface LegalDocumentPageProps {
  forcedSlug?: string;
}

function renderTextWithPlaceholders(text: string): React.ReactNode {
  const normalized = normalizePublicSupportEmail(text);
  const parts = normalized.split(/(\[PREENCHER:[^\]]+\]|suportecobragamesjr@gmail\.com)/gi);
  if (parts.length === 1) return normalized;
  return parts.map((part, idx) => {
    if (part.startsWith('[PREENCHER:')) {
      return (
        <span
          key={idx}
          className="inline px-1.5 py-0.5 rounded bg-amber-100 text-amber-950 font-semibold text-[0.92em] border border-amber-300"
        >
          {part}
        </span>
      );
    }
    if (part.toLowerCase() === SUPPORT_CONFIG.email) {
      return (
        <a
          key={idx}
          href={SUPPORT_CONFIG.mailto}
          className="font-semibold text-blue-700 hover:text-blue-900 underline break-all select-all"
        >
          {SUPPORT_CONFIG.email}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function LegalDocumentPage({ forcedSlug }: LegalDocumentPageProps) {
  const params = useParams<{ slug?: string }>();
  const resolvedSlug = resolveLegalSlug(forcedSlug || params.slug);

  const [documentData, setDocumentData] = useState<LegalDocument>(() =>
    LegalService.getDefaultDocument(resolvedSlug)
  );
  const [versions, setVersions] = useState<LegalDocumentVersion[]>([]);
  const [selectedHistoricalVersion, setSelectedHistoricalVersion] =
    useState<LegalDocumentVersion | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Explicit terms/privacy acceptance state (never pre-checked)
  const [savedConsent, setSavedConsent] = useState(() => LegalService.getSavedConsent());
  const [acceptCheckbox, setAcceptCheckbox] = useState(false);
  const [acceptSaving, setAcceptSaving] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedHistoricalVersion(null);
    setAcceptCheckbox(false);
    setDocumentData(LegalService.getDefaultDocument(resolvedSlug));

    let mounted = true;
    LegalService.getDocument(resolvedSlug).then((doc) => {
      if (mounted) {
        setDocumentData(doc);
      }
    });

    LegalService.getDocumentVersions(resolvedSlug).then((list) => {
      if (mounted) setVersions(list);
    });

    const onConsentUpdate = () => setSavedConsent(LegalService.getSavedConsent());
    window.addEventListener(CONSENT_UPDATED_EVENT, onConsentUpdate);
    return () => {
      mounted = false;
      window.removeEventListener(CONSENT_UPDATED_EVENT, onConsentUpdate);
    };
  }, [resolvedSlug]);

  const activeDisplay = selectedHistoricalVersion || documentData;
  const isTermsOrPrivacy =
    resolvedSlug === 'termos-de-uso' || resolvedSlug === 'politica-de-privacidade';
  const alreadyAcceptedCurrent =
    Boolean(savedConsent?.termsAccepted) &&
    (resolvedSlug === 'termos-de-uso'
      ? savedConsent?.termsVersion === documentData.version
      : savedConsent?.privacyVersion === documentData.version);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleAcceptVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptCheckbox) return;
    setAcceptSaving(true);
    try {
      const updated = await LegalService.saveConsentPreferences({
        analytics: savedConsent?.analytics === true,
        marketing: savedConsent?.marketing === true,
        termsAccepted: true,
        termsVersion:
          resolvedSlug === 'termos-de-uso'
            ? documentData.version
            : savedConsent?.termsVersion || documentData.version,
        privacyVersion:
          resolvedSlug === 'politica-de-privacidade'
            ? documentData.version
            : savedConsent?.privacyVersion || documentData.version,
        source: 'legal_center'
      });
      setSavedConsent(updated);
      setAcceptCheckbox(false);
    } finally {
      setAcceptSaving(false);
    }
  };

  const relatedDocs = DEFAULT_LEGAL_DOCUMENTS.filter(
    (d) => d.slug !== resolvedSlug && !d.isExternalRoute
  ).slice(0, 6);

  const seoTitle = `${documentData.title} | Cobra Games Jr`;
  const seoDescription = truncateSeoText(
    documentData.summary ||
      `${documentData.title} oficial do portal Cobra Games Jr — jogos online grátis.`,
    158
  );
  const canonicalRoute = documentData.routePath || `/${documentData.slug}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalRoute}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: canonicalRoute,
              name: seoTitle,
              description: seoDescription,
              dateModified: documentData.updatedAt,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              { name: documentData.shortTitle, path: canonicalRoute },
            ]),
          ],
        }}
      />
      {/* Header */}
      <header className="sticky top-0 z-40 bg-blue-900 text-white border-b border-blue-800 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/central-juridica"
              className="inline-flex items-center gap-2 text-sm font-bold text-blue-100 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">Central Jurídica</span>
            </Link>
            <span className="text-blue-400 hidden sm:inline">/</span>
            <Link
              to="/"
              className="hidden sm:inline text-sm font-semibold text-blue-200 hover:text-white transition-colors"
            >
              Portal COBRA GAMES JR
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedLink ? 'Link copiado' : 'Copiar link'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
            <button
              type="button"
              onClick={() => LegalService.openPrivacyPreferences()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Privacidade</span>
            </button>
          </div>
        </div>
      </header>

      {/* Document Title Header */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 mb-4 print:hidden"
          >
            <Link to="/" className="hover:text-blue-700">
              Início
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/central-juridica" className="hover:text-blue-700">
              Central Jurídica
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-900">{documentData.shortTitle}</span>
          </nav>

          {selectedHistoricalVersion && (
            <div className="mb-5 p-4 bg-amber-50 border border-amber-300 rounded-xl flex flex-wrap items-center justify-between gap-3 text-sm text-amber-950">
              <div>
                <strong>Visualizando versão histórica arquivada (v{selectedHistoricalVersion.version})</strong>{' '}
                — publicada em {formatIsoDatePtBr(selectedHistoricalVersion.updatedAt)}.
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistoricalVersion(null)}
                className="px-3 py-1.5 bg-amber-900 text-white text-xs font-bold rounded-lg hover:bg-amber-800 cursor-pointer"
              >
                Voltar para versão vigente (v{documentData.version})
              </button>
            </div>
          )}

          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700 mb-2">
            COBRA GAMES JR · Documento Oficial
          </p>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 [text-wrap:balance] max-w-4xl">
            {activeDisplay.title}
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-3xl leading-relaxed">
            {activeDisplay.summary}
          </p>

          <dl className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs sm:text-sm">
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Versão
              </dt>
              <dd className="mt-0.5 font-extrabold text-slate-900">v{activeDisplay.version}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Data de Publicação
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {formatIsoDatePtBr(activeDisplay.publishedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Última Atualização
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {formatIsoDatePtBr(activeDisplay.updatedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Base Legal Principal
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {activeDisplay.legalBasis.join(' · ')}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Content + Sticky TOC */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar TOC */}
        <aside className="lg:col-span-4 xl:col-span-3 print:hidden">
          <div className="lg:sticky lg:top-24 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Índice deste Documento
              </h2>
              <nav className="space-y-1.5">
                {activeDisplay.sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block py-1.5 text-sm text-slate-600 hover:text-blue-700 font-medium transition-colors leading-snug"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Outros Documentos
              </h2>
              <ul className="space-y-2 text-sm">
                {relatedDocs.map((rel) => (
                  <li key={rel.slug}>
                    <Link
                      to={rel.routePath}
                      className="text-slate-700 hover:text-blue-700 font-medium transition-colors"
                    >
                      {rel.shortTitle}
                    </Link>
                  </li>
                ))}
                <li className="pt-2 border-t border-slate-100">
                  <Link
                    to="/central-juridica#canal-lgpd"
                    className="text-blue-700 hover:underline font-bold"
                  >
                    Abrir Canal LGPD →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </aside>

        {/* Editorial Body */}
        <article className="lg:col-span-8 xl:col-span-9 space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-10">
            {activeDisplay.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pb-2 border-b border-slate-200">
                  {section.title}
                </h2>

                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-slate-700 leading-[1.75] text-[15px] sm:text-base">
                    {renderTextWithPlaceholders(p)}
                  </p>
                ))}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="space-y-2.5 pl-5 list-disc text-slate-700 text-[15px] sm:text-base leading-[1.7]">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{renderTextWithPlaceholders(b)}</li>
                    ))}
                  </ul>
                )}

                {section.table && (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead className="bg-slate-100 text-slate-800 border-b border-slate-200">
                        <tr>
                          {section.table.headers.map((h, i) => (
                            <th key={i} className="px-4 py-3 font-bold text-xs uppercase tracking-wider">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="align-top bg-white even:bg-slate-50/50">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-4 py-3 text-slate-700 leading-relaxed ${
                                  cIdx === 0 ? 'font-semibold text-slate-900' : ''
                                }`}
                              >
                                {renderTextWithPlaceholders(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {section.callout && (
                  <div
                    className={`p-4 rounded-lg border text-sm leading-relaxed flex items-start gap-3 ${
                      section.callout.type === 'warning'
                        ? 'bg-amber-50 border-amber-200 text-amber-950'
                        : 'bg-blue-50/70 border-blue-200 text-slate-800'
                    }`}
                  >
                    {section.callout.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    )}
                    <p>{renderTextWithPlaceholders(section.callout.text)}</p>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Official Dark-Theme Support Card on Privacy Policy, Terms of Use & Legal Pages */}
          <div className="print:hidden">
            <SupportContactCard
              title={SUPPORT_CONFIG.name}
              description={
                resolvedSlug === 'politica-de-privacidade'
                  ? 'Precisa entrar em contato sobre privacidade, proteção de dados ou dúvidas gerais? Fale diretamente com o e-mail oficial de suporte do Cobra Games Jr.'
                  : resolvedSlug === 'termos-de-uso'
                    ? 'Em caso de dúvidas sobre estes Termos de Uso, problemas técnicos, sugestões ou denúncias, entre em contato com o suporte oficial do Cobra Games Jr.'
                    : 'Precisa de atendimento ou esclarecimentos sobre este documento? Fale diretamente com o suporte oficial do Cobra Games Jr.'
              }
              showTopics={resolvedSlug === 'termos-de-uso'}
            />
          </div>

          {/* Explicit Versioned Acceptance Widget for Terms & Privacy */}
          {isTermsOrPrivacy && !selectedHistoricalVersion && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 print:hidden">
              <h3 className="text-base font-extrabold text-slate-900 mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-700" />
                Registro de Aceite — Versão v{documentData.version}
              </h3>

              {alreadyAcceptedCurrent ? (
                <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
                  Seu aceite para a versão vigente (<strong>v{documentData.version}</strong>) já está
                  registrado neste dispositivo desde{' '}
                  {savedConsent?.updatedAt
                    ? new Date(savedConsent.updatedAt).toLocaleString('pt-BR')
                    : 'hoje'}
                  .
                </p>
              ) : (
                <form onSubmit={handleAcceptVersion} className="space-y-4">
                  <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptCheckbox}
                      onChange={(e) => setAcceptCheckbox(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                    />
                    <span>
                      Confirmo que li e concordo com {documentData.title} (versão v
                      {documentData.version}).
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={!acceptCheckbox || acceptSaving}
                    className="min-h-[44px] px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    {acceptSaving ? 'Salvando...' : `Registrar Aceite (v${documentData.version})`}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Immutable Version History */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 print:hidden">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-700" />
                Histórico de Versões deste Documento
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                Registro imutável
              </span>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span>Versão v{documentData.version} (Vigente)</span>
                    <span className="text-xs font-normal text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatIsoDatePtBr(documentData.updatedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {documentData.lastChangeNote || 'Versão auditada e publicada na plataforma.'}
                  </p>
                </div>
                {selectedHistoricalVersion && (
                  <button
                    type="button"
                    onClick={() => setSelectedHistoricalVersion(null)}
                    className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    Ver vigente
                  </button>
                )}
              </div>

              {versions
                .filter((v) => v.version !== documentData.version)
                .map((ver) => (
                  <div
                    key={ver.id}
                    className="p-4 rounded-lg bg-white border border-slate-200 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <span>Versão v{ver.version}</span>
                        <span className="text-xs font-normal text-slate-500">
                          {formatIsoDatePtBr(ver.updatedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{ver.changeNote}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHistoricalVersion(ver);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Consultar versão
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </article>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} COBRA GAMES JR · https://cobra-games-jr.vercel.app/</p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SUPPORT_CONFIG.mailto}
              className="text-blue-700 hover:underline font-bold break-all"
            >
              Suporte: {SUPPORT_CONFIG.email}
            </a>
            <Link to="/contato" className="hover:text-blue-700 font-semibold">
              Contato
            </Link>
            <Link to="/ajuda" className="hover:text-blue-700 font-semibold">
              Ajuda
            </Link>
            <Link to="/central-juridica" className="hover:text-blue-700 font-semibold">
              Central Jurídica
            </Link>
            <Link to="/central-juridica#canal-lgpd" className="hover:text-blue-700 font-semibold">
              Solicitar Exclusão / LGPD
            </Link>
            <button
              type="button"
              onClick={() => LegalService.openPrivacyPreferences()}
              className="hover:text-blue-700 font-semibold cursor-pointer"
            >
              Preferências de Cookies
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
