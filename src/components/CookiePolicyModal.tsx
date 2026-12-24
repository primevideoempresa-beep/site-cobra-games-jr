import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Cookie, Settings, ExternalLink } from 'lucide-react';
import { LegalDocument, formatIsoDatePtBr } from '../data/legalDocuments';
import { LegalService } from '../services/legalService';

interface CookiePolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPreferences?: () => void;
}

export const CookiePolicyModal: React.FC<CookiePolicyModalProps> = ({
  isOpen,
  onClose,
  onOpenPreferences
}) => {
  const [docData, setDocData] = useState<LegalDocument>(() =>
    LegalService.getDefaultDocument('politica-de-cookies')
  );

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    LegalService.getDocument('politica-de-cookies').then((doc) => {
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
      id="cookie-policy-modal"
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
              <Cookie className="w-5 h-5" />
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
            aria-label="Fechar Política de Cookies"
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
                <p key={idx}>{p}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 space-y-1.5">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200">
                      <tr>
                        {section.table.headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 font-bold text-slate-800">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="bg-white">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 align-top text-slate-700">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link
              to="/politica-de-cookies"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
            >
              <span>Abrir página completa</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenPreferences) {
                  onOpenPreferences();
                } else {
                  LegalService.openPrivacyPreferences();
                }
              }}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Alterar Preferências</span>
            </button>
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
