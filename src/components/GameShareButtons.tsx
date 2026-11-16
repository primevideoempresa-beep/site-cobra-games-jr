import React, { useState, useRef, useEffect } from 'react';
import { Share2, Check } from 'lucide-react';
import { AnalyticsService } from '../services/analytics';

interface GameShareButtonsProps {
  game: {
    id?: string;
    title?: string;
    category?: string;
  };
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.188.109-1.922-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.453-5.266-4.656-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.109.203-.156.344-.313.516-.156.188-.328.406-.469.547-.156.156-.313.328-.141.641.188.313.813 1.344 1.75 2.172 1.203 1.078 2.219 1.406 2.531 1.563.313.156.5.125.688-.078.188-.219.797-.938 1.016-1.25.219-.313.422-.266.719-.156.297.109 1.875.891 2.188 1.047.313.156.531.234.609.359.078.141.078.797-.172 1.5z" />
  </svg>
);

const TwitterIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
  </svg>
);

export const GameShareButtons: React.FC<GameShareButtonsProps> = ({ game }) => {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const gameTitle = String(game?.title || 'Jogo Cobra Games Jr');
  const gameCategory = String(game?.category || 'Jogo Casual');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = game?.id ? `${origin}/game/${encodeURIComponent(String(game.id))}` : origin;
  const shareTitle = `Jogue ${gameTitle} na Cobra Games Jr!`;
  const shareText = `Confira ${gameTitle} (${gameCategory}) na Cobra Games Jr e jogue agora!`;

  const trackShare = (channel: 'webshare' | 'whatsapp' | 'twitter' | 'facebook' | 'clipboard') => {
    try {
      const slug = String(game?.id || gameTitle)
        .replace(/[^a-zA-Z0-9_\-]/g, '_')
        .toLowerCase();
      AnalyticsService.trackGameClick(`${slug}_share_${channel}`);
    } catch {
      // Non-critical telemetry
    }
  };

  const copyLinkFallback = async () => {
    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        didCopy = true;
      }
    } catch {
      // Fallback to execCommand below
    }

    if (!didCopy && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
      trackShare('clipboard');
      window.dispatchEvent(
        new CustomEvent('show-toast', {
          detail: {
            title: 'Link copiado!',
            message: `Compartilhe "${gameTitle}" com seus amigos.`,
            type: 'info',
            duration: 3500,
          },
        })
      );
    }
  };

  const handleWebShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        trackShare('webshare');
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
        // Fall through to clipboard copy if Web Share fails (e.g. iframe policy)
      }
    }
    await copyLinkFallback();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;

  return (
    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={handleWebShare}
        aria-label={`Compartilhar ${gameTitle}`}
        title="Compartilhar via Web Share"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-200/70 hover:border-blue-200 transition-all cursor-pointer active:scale-95 min-h-[34px]"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <Share2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{copied ? 'Copiado!' : 'Compartilhar'}</span>
      </button>

      <div
        className="flex items-center gap-1.5"
        role="group"
        aria-label={`Compartilhar ${gameTitle} nas redes sociais`}
      >
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare('whatsapp')}
          aria-label={`Compartilhar ${gameTitle} no WhatsApp`}
          title="Compartilhar no WhatsApp"
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white border border-emerald-200/60 hover:border-emerald-500 transition-all active:scale-95"
        >
          <WhatsAppIcon className="w-4 h-4" />
        </a>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare('twitter')}
          aria-label={`Compartilhar ${gameTitle} no Twitter`}
          title="Compartilhar no Twitter / X"
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-sky-50 text-sky-600 hover:bg-sky-500 hover:text-white border border-sky-200/60 hover:border-sky-500 transition-all active:scale-95"
        >
          <TwitterIcon className="w-3.5 h-3.5" />
        </a>

        <a
          href={facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare('facebook')}
          aria-label={`Compartilhar ${gameTitle} no Facebook`}
          title="Compartilhar no Facebook"
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border border-blue-200/60 hover:border-blue-600 transition-all active:scale-95"
        >
          <FacebookIcon className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
