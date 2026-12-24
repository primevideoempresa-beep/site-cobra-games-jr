import React, { useState } from 'react';
import { Check, Copy, Headphones, Mail, CheckCircle2 } from 'lucide-react';
import { SUPPORT_CONFIG, SUPPORT_TOPICS, copyTextToClipboard } from '../lib/supportConfig';

interface CopyableSupportEmailProps {
  className?: string;
  compact?: boolean;
}

/**
 * Displays the official support email legibly with selection support,
 * clickable mailto link, and one-tap copy button for desktop, mobile, and tablet.
 */
export const CopyableSupportEmail: React.FC<CopyableSupportEmailProps> = ({
  className = '',
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(SUPPORT_CONFIG.email);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${
        compact ? '' : 'bg-slate-950/70 border border-slate-700/80 rounded-xl px-3.5 py-2.5'
      } ${className}`}
    >
      <a
        href={SUPPORT_CONFIG.mailto}
        className={`font-mono font-semibold text-cyan-300 hover:text-white transition-colors select-all break-all ${
          compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
        }`}
        title={`Enviar e-mail para ${SUPPORT_CONFIG.email}`}
      >
        {SUPPORT_CONFIG.email}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copiar e-mail oficial de suporte"
        className={`inline-flex items-center gap-1.5 rounded-lg font-bold transition-colors cursor-pointer shrink-0 ${
          copied
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/80'
        } ${compact ? 'px-2.5 py-1.5 text-[11px] min-h-[32px]' : 'px-3 py-1.5 text-xs min-h-[36px]'}`}
      >
        {copied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
        <span>{copied ? 'Copiado!' : 'Copiar e-mail'}</span>
      </button>
    </div>
  );
};

interface SupportMailtoButtonProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official CTA button that opens the device's default email app
 * addressed to suportecobragamesjr@gmail.com.
 */
export const SupportMailtoButton: React.FC<SupportMailtoButtonProps> = ({
  className = '',
  size = 'md',
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'px-4 py-2.5 text-xs sm:text-sm min-h-[42px]'
      : size === 'lg'
        ? 'px-6 py-3.5 text-sm sm:text-base min-h-[48px]'
        : 'px-5 py-3 text-sm min-h-[44px]';

  return (
    <a
      href={SUPPORT_CONFIG.mailto}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold shadow-lg shadow-blue-950/40 transition-all text-center ${sizeClasses} ${className}`}
    >
      <Mail className="w-4 h-4 shrink-0" />
      <span>{SUPPORT_CONFIG.contactButtonLabel}</span>
    </a>
  );
};

interface SupportContactCardProps {
  title?: string;
  description?: string;
  showTopics?: boolean;
  className?: string;
}

/**
 * Dark-theme Cobra Games Jr official support identification & action card.
 */
export const SupportContactCard: React.FC<SupportContactCardProps> = ({
  title = SUPPORT_CONFIG.name,
  description = SUPPORT_CONFIG.purpose,
  showTopics = false,
  className = '',
}) => {
  return (
    <div
      className={`bg-slate-900 text-slate-200 border border-slate-800 rounded-2xl p-5 sm:p-7 shadow-xl ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/30 text-cyan-300 flex items-center justify-center shrink-0">
          <Headphones className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-400 mb-1">
              Canal Oficial de Atendimento
            </p>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">{title}</h3>
            <p className="text-sm text-slate-400 leading-relaxed mt-1">{description}</p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-400">
              E-mail oficial de suporte:
            </span>
            <CopyableSupportEmail />
          </div>

          {showTopics && (
            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Tipos de atendimento recebidos:
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-300">
                {SUPPORT_TOPICS.map((topic) => (
                  <li key={topic.id} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>{topic.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <SupportMailtoButton />
          </div>
        </div>
      </div>
    </div>
  );
};
