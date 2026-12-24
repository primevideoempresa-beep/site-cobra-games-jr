import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Shield, ExternalLink } from 'lucide-react';
import { LegalDocument, formatIsoDatePtBr } from '../data/legalDocuments';
import { LegalService } from '../services/legalService';
import { normalizePublicSupportEmail } from '../lib/supportConfig';
import { SupportContactCard } from './SupportContactPanel';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCookiePolicy?: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  onOpenCookiePolicy
}) => {
  const [docData, setDocData] = useState<LegalDocument>(() =>
    LegalService.getDefaultDocument('politica-de-privacidade')
  );

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    LegalService.getDocument('politica-de-privacidade').then((doc) => {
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

  return (
    <div
      id="privacy-policy-modal"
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
              <Shield className="w-5 h-5" />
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
            aria-label="Fechar Política de Privacidade"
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
              {section.callout && (
                <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-slate-800">
                  {normalizePublicSupportEmail(section.callout.text)}
                </div>
              )}
            </section>
          ))}

          <SupportContactCard
            description="Em caso de dúvidas sobre esta Política de Privacidade ou solicitações relacionadas aos seus dados, fale com o suporte oficial."
          />
        </div>

        <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link
              to="/politica-de-privacidade"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
            >
              <span>Abrir página completa</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {onOpenCookiePolicy && (
              <button
                type="button"
                onClick={onOpenCookiePolicy}
                className="text-slate-600 hover:text-blue-700 underline cursor-pointer"
              >
                Ver Política de Cookies
              </button>
            )}
            <Link
              to="/central-juridica#canal-lgpd"
              onClick={onClose}
              className="text-slate-600 hover:text-blue-700 underline"
            >
              Canal LGPD / Exclusão
            </Link>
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
