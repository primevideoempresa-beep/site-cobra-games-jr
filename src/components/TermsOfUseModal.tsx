import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Scale, ExternalLink, CheckCircle2 } from 'lucide-react';
import { LegalDocument, formatIsoDatePtBr } from '../data/legalDocuments';
import { LegalService } from '../services/legalService';
import { normalizePublicSupportEmail } from '../lib/supportConfig';
import { SupportContactCard } from './SupportContactPanel';

interface TermsOfUseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPrivacyPolicy?: () => void;
}

export const TermsOfUseModal: React.FC<TermsOfUseModalProps> = ({
  isOpen,
  onClose,
  onOpenPrivacyPolicy
}) => {
  const [docData, setDocData] = useState<LegalDocument>(() =>
    LegalService.getDefaultDocument('termos-de-uso')
  );
  // NEVER pre-checked!
  const [acceptedCheckbox, setAcceptedCheckbox] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAcceptedCheckbox(false);
    setSavedNotice(null);
    let mounted = true;
    LegalService.getDocument('termos-de-uso').then((doc) => {
      if (mounted) setDocData(doc);
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      mounted = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const alreadyAccepted = LegalService.hasAcceptedCurrentTerms(docData.version);

  const handleRecordAcceptance = async () => {
    if (!acceptedCheckbox) return;
    setSaving(true);
    try {
      const existing = LegalService.getSavedConsent();
      await LegalService.saveConsentPreferences({
        analytics: existing?.analytics === true,
        marketing: existing?.marketing === true,
        termsAccepted: true,
        termsVersion: docData.version,
        source: 'terms_modal'
      });
      setSavedNotice(`Aceite registrado para os Termos de Uso v${docData.version}.`);
      setAcceptedCheckbox(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="terms-of-use-modal"
      data-modal-overlay="true"
      role="dialog"
      aria-modal="true"
      aria-label={docData.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-slate-800 w-full max-w-4xl max-h-[92dvh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="bg-blue-900 text-white p-5 sm:p-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black tracking-tight truncate">
                {docData.title}
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Versão v{docData.version} · Publicação: {formatIsoDatePtBr(docData.publishedAt)} ·
                Atualização: {formatIsoDatePtBr(docData.updatedAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar Termos de Uso"
            onClick={onClose}
            className="text-blue-100 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto space-y-6 text-sm leading-relaxed text-slate-700">
          <p className="text-slate-600">{docData.summary}</p>

          {docData.sections.map((section) => (
            <section key={section.id} className="space-y-2.5 pt-4 border-t border-slate-100 first:border-t-0 first:pt-0">
              <h3 className="text-base font-extrabold text-slate-900">{section.title}</h3>
              {section.paragraphs.map((p, idx) => (
                <p key={idx}>{normalizePublicSupportEmail(p)}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 space-y-1.5">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>{normalizePublicSupportEmail(b)}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <SupportContactCard
            description="Precisa de ajuda ou tem dúvidas sobre os Termos de Uso do Cobra Games Jr? Fale diretamente com o suporte oficial."
          />

          {/* Explicit Versioned Acceptance */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            {alreadyAccepted || savedNotice ? (
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {savedNotice || `Seu aceite para os Termos v${docData.version} está registrado neste dispositivo.`}
                </span>
              </div>
            ) : (
              <>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedCheckbox}
                    onChange={(e) => setAcceptedCheckbox(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                  />
                  <span>
                    Li e concordo com os Termos de Uso e Termos de Serviço (v{docData.version}).
                  </span>
                </label>
                <button
                  type="button"
                  disabled={!acceptedCheckbox || saving}
                  onClick={handleRecordAcceptance}
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? 'Registrando...' : `Registrar Aceite (v${docData.version})`}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link
              to="/termos-de-uso"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
            >
              <span>Abrir página completa</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {onOpenPrivacyPolicy && (
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="text-slate-600 hover:text-blue-700 underline cursor-pointer"
              >
                Ver Política de Privacidade
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[40px] rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
