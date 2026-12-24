import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, Settings, Check, X, Shield, BarChart3, Megaphone, Scale } from 'lucide-react';
import {
  CONSENT_UPDATED_EVENT,
  LegalService,
  OPEN_PRIVACY_PREFS_EVENT
} from '../services/legalService';
import { CURRENT_LEGAL_BUNDLE_VERSION } from '../data/legalDocuments';

interface CookieConsentBannerProps {
  onOpenPolicy?: () => void;
  isPreferencesOpen?: boolean;
  setIsPreferencesOpen?: (open: boolean) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPolicy,
  isPreferencesOpen: externalOpen,
  setIsPreferencesOpen: setExternalOpen
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isPreferencesOpen = typeof externalOpen === 'boolean' ? externalOpen : internalOpen;
  const setIsPreferencesOpen = (open: boolean) => {
    setInternalOpen(open);
    setExternalOpen?.(open);
  };

  // LGPD compliance: optional categories ALWAYS start unchecked (false) until explicit opt-in
  const [showBanner, setShowBanner] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  const syncFromSaved = () => {
    const saved = LegalService.getSavedConsent();
    if (!saved) {
      setShowBanner(true);
      setAnalytics(false);
      setMarketing(false);
      setTermsAccepted(false);
    } else {
      setShowBanner(false);
      setAnalytics(saved.analytics === true);
      setMarketing(saved.marketing === true);
      setTermsAccepted(saved.termsAccepted === true);
    }
  };

  useEffect(() => {
    syncFromSaved();

    const handleOpenPrefs = () => {
      syncFromSaved();
      setIsPreferencesOpen(true);
    };
    const handleConsentUpdated = () => {
      syncFromSaved();
    };

    window.addEventListener(OPEN_PRIVACY_PREFS_EVENT, handleOpenPrefs);
    window.addEventListener(CONSENT_UPDATED_EVENT, handleConsentUpdated);
    return () => {
      window.removeEventListener(OPEN_PRIVACY_PREFS_EVENT, handleOpenPrefs);
      window.removeEventListener(CONSENT_UPDATED_EVENT, handleConsentUpdated);
    };
  }, []);

  const persistConsent = async (prefs: {
    analytics: boolean;
    marketing: boolean;
    termsAccepted?: boolean;
    source: 'banner' | 'preferences';
  }) => {
    setSaving(true);
    try {
      await LegalService.saveConsentPreferences({
        analytics: prefs.analytics,
        marketing: prefs.marketing,
        termsAccepted: prefs.termsAccepted,
        source: prefs.source
      });
      setAnalytics(prefs.analytics);
      setMarketing(prefs.marketing);
      if (typeof prefs.termsAccepted === 'boolean') {
        setTermsAccepted(prefs.termsAccepted);
      }
      setShowBanner(false);
      setIsPreferencesOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAcceptAll = () => {
    persistConsent({
      analytics: true,
      marketing: true,
      source: isPreferencesOpen ? 'preferences' : 'banner'
    });
  };

  const handleRejectNonEssential = () => {
    persistConsent({
      analytics: false,
      marketing: false,
      source: isPreferencesOpen ? 'preferences' : 'banner'
    });
  };

  const handleSaveCustom = () => {
    persistConsent({
      analytics,
      marketing,
      termsAccepted,
      source: 'preferences'
    });
  };

  return (
    <>
      {/* Floating Bottom Cookie Banner */}
      {showBanner && !isPreferencesOpen && (
        <div
          id="cookie-consent-banner"
          role="dialog"
          aria-label="Aviso de privacidade e cookies"
          className="fixed bottom-0 left-0 right-0 z-40 p-4 sm:p-6 pb-[max(16px,env(safe-area-inset-bottom,16px))] bg-slate-950/98 border-t border-slate-800 text-white shadow-2xl backdrop-blur-md"
        >
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-5">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-600/30 border border-blue-500/30 flex items-center justify-center shrink-0 text-amber-400 mt-0.5">
                <Cookie className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-white">
                  Sua privacidade e controle de dados (LGPD)
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  A <strong>COBRA GAMES JR</strong> usa armazenamento local essencial para o
                  funcionamento dos jogos. Cookies e telemetria opcionais (Google Analytics,
                  Firebase e Google AdSense) permanecem <strong>desativados por padrão</strong> até
                  que você autorize expressamente.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  {onOpenPolicy ? (
                    <button
                      type="button"
                      onClick={onOpenPolicy}
                      className="text-blue-400 hover:text-blue-300 underline font-medium cursor-pointer py-1"
                    >
                      Política de Cookies
                    </button>
                  ) : (
                    <Link
                      to="/politica-de-cookies"
                      className="text-blue-400 hover:text-blue-300 underline font-medium py-1"
                    >
                      Política de Cookies
                    </Link>
                  )}
                  <span className="text-slate-600">·</span>
                  <Link
                    to="/politica-de-privacidade"
                    className="text-slate-300 hover:text-white underline font-medium py-1"
                  >
                    Política de Privacidade
                  </Link>
                  <span className="text-slate-600">·</span>
                  <Link
                    to="/central-juridica"
                    className="text-slate-300 hover:text-white underline font-medium py-1"
                  >
                    Central Jurídica
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto shrink-0 pt-1 lg:pt-0">
              <button
                type="button"
                disabled={saving}
                onClick={handleRejectNonEssential}
                className="flex-1 sm:flex-initial px-3.5 sm:px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                Apenas Essenciais
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsPreferencesOpen(true)}
                className="flex-1 sm:flex-initial px-3.5 sm:px-4 py-2.5 rounded-xl border border-blue-600/50 bg-blue-950/40 hover:bg-blue-900/50 text-blue-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <Settings className="w-4 h-4" />
                <span>Personalizar</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleAcceptAll}
                className="w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-lg shadow-blue-600/30 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <Check className="w-4 h-4" />
                <span>Aceitar Todos</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      {isPreferencesOpen && (
        <div
          id="cookie-preferences-overlay"
          data-modal-overlay="true"
          role="dialog"
          aria-modal="true"
          aria-label="Preferências de Privacidade e Cookies"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPreferencesOpen(false);
          }}
        >
          <div className="bg-white text-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]">
            <div className="bg-slate-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    Preferências de Privacidade e Cookies
                  </h3>
                  <p className="text-xs text-slate-400">
                    Nenhuma opção não essencial vem pré-marcada. Você decide o que autorizar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar preferências"
                onClick={() => setIsPreferencesOpen(false)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm">
              <p className="text-slate-600 leading-relaxed">
                Alterações são aplicadas imediatamente ao Google Consent Mode v2 e à telemetria do
                portal. Consulte detalhes completos na{' '}
                <Link
                  to="/politica-de-cookies"
                  onClick={() => setIsPreferencesOpen(false)}
                  className="text-blue-700 font-bold hover:underline"
                >
                  Política de Cookies
                </Link>{' '}
                e na{' '}
                <Link
                  to="/central-juridica"
                  onClick={() => setIsPreferencesOpen(false)}
                  className="text-blue-700 font-bold hover:underline"
                >
                  Central Jurídica
                </Link>
                .
              </p>

              {/* Necessary */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-700" />
                    <span className="font-bold text-slate-900">Estritamente Necessários</span>
                    <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                      · Sempre ativo
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Indispensáveis para salvar suas escolhas de consentimento, preferências de tela
                    e funcionamento básico dos jogos no navegador.
                  </p>
                </div>
                <div className="text-xs text-slate-500 font-bold px-2 py-1 shrink-0">Ativo</div>
              </div>

              {/* Analytics */}
              <div className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4 hover:border-slate-300 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-blue-700" />
                    <span className="font-bold text-slate-900">Medição e Desempenho (Analytics)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Autoriza o Google Analytics 4, Firebase Analytics e telemetria de visitas/eventos
                    no Firestore para medirmos audiência e desempenho técnico dos jogos.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                  <input
                    type="checkbox"
                    aria-label="Autorizar cookies analíticos e de desempenho"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                </label>
              </div>

              {/* Marketing */}
              <div className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4 hover:border-slate-300 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-amber-700" />
                    <span className="font-bold text-slate-900">
                      Publicidade e Marketing (Google AdSense)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Autoriza armazenamento e personalização de anúncios via Google AdSense
                    (ad_storage, ad_user_data e ad_personalization).
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                  <input
                    type="checkbox"
                    aria-label="Autorizar cookies de publicidade e marketing"
                    checked={marketing}
                    onChange={(e) => setMarketing(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                </label>
              </div>

              {/* Optional Terms Acknowledgment (unchecked by default) */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    <strong className="text-slate-900 inline-flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-blue-700" />
                      Registrar concordância com os Termos vigentes (v{CURRENT_LEGAL_BUNDLE_VERSION}):
                    </strong>{' '}
                    declaro que li e concordo com os{' '}
                    <Link
                      to="/termos-de-uso"
                      onClick={() => setIsPreferencesOpen(false)}
                      className="text-blue-700 underline font-semibold"
                    >
                      Termos de Uso
                    </Link>{' '}
                    e a{' '}
                    <Link
                      to="/politica-de-privacidade"
                      onClick={() => setIsPreferencesOpen(false)}
                      className="text-blue-700 underline font-semibold"
                    >
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleRejectNonEssential}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Rejeitar Não Essenciais
              </button>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveCustom}
                  className="flex-1 sm:flex-initial px-5 py-2.5 min-h-[44px] rounded-xl border border-blue-600 text-blue-700 hover:bg-blue-50 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Salvar Preferências
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleAcceptAll}
                  className="flex-1 sm:flex-initial px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-md shadow-blue-600/20"
                >
                  Aceitar Todos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
