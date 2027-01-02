import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  RotateCcw,
  Gamepad2,
  Download,
  Share2,
  Wrench,
  Monitor,
  Check,
  ChevronDown,
  ChevronRight,
  Play,
} from 'lucide-react';
import { resolveGameIframeUrl, isGameUrlPendingPublisher } from '../lib/publisherApi';
import { AnalyticsService } from '../services/analytics';
import { CatalogService, type PublicGameItem } from '../services/catalogService';
import { type GameDisplayMode } from '../data';
import {
  GameStageViewport,
  GAME_DISPLAY_PRESETS,
  type GameViewportHint,
} from '../components/GameStageViewport';
import { SeoHead } from '../components/SeoHead';
import { GameShareButtons } from '../components/GameShareButtons';
import { NotFoundPage } from './NotFoundPage';
import {
  buildGameSeo,
  getCategorySlug,
  getGameCanonicalPath,
  getGameImageAlt,
  getGamePlatforms,
} from '../lib/seo';
import { toast } from 'sonner';

const VALID_DISPLAY_MODES = new Set<GameDisplayMode>(
  GAME_DISPLAY_PRESETS.map((p) => p.value)
);

function resolveCatalogDisplayMode(raw?: string): GameDisplayMode | null {
  if (!raw) return null;
  if (VALID_DISPLAY_MODES.has(raw as GameDisplayMode)) return raw as GameDisplayMode;
  if (raw === 'landscape') return '16:9';
  if (raw === 'portrait') return '9:16';
  if (raw === 'external') return 'expand';
  if (raw === 'responsive') return 'auto';
  return null;
}

function getStoredDisplayMode(gameId?: string): GameDisplayMode | null {
  if (!gameId || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`cg_display_mode_${gameId}`);
    if (raw && VALID_DISPLAY_MODES.has(raw as GameDisplayMode)) {
      return raw as GameDisplayMode;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

function saveStoredDisplayMode(gameId: string | undefined, mode: GameDisplayMode): void {
  if (!gameId || typeof window === 'undefined') return;
  try {
    if (mode === 'auto') {
      window.localStorage.removeItem(`cg_display_mode_${gameId}`);
    } else {
      window.localStorage.setItem(`cg_display_mode_${gameId}`, mode);
    }
  } catch {
    // Ignore restricted storage access
  }
}

export const GamePlayerPage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const [game, setGame] = useState<PublicGameItem | null>(null);
  const [relatedGames, setRelatedGames] = useState<PublicGameItem[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isGameReady, setIsGameReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<GameDisplayMode>('auto');
  const [isDisplayMenuOpen, setIsDisplayMenuOpen] = useState(false);
  const [viewportHint, setViewportHint] = useState<GameViewportHint | null>(null);

  const resolvedGameId = game?.id || gameId;
  const gameSeo = useMemo(() => (game ? buildGameSeo(game) : null), [game]);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const displayMenuRef = useRef<HTMLDivElement>(null);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
  }, []);

  // Close display preset dropdown on outside click or Escape
  useEffect(() => {
    if (!isDisplayMenuOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (displayMenuRef.current && target && !displayMenuRef.current.contains(target)) {
        setIsDisplayMenuOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDisplayMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isDisplayMenuOpen]);

  // Sync React fullscreen state with native browser Fullscreen API & Escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        null;
      if (!fsEl) {
        setIsFullscreen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      const targetEl = stageWrapperRef.current as any;
      if (targetEl) {
        try {
          if (typeof targetEl.requestFullscreen === 'function') {
            await targetEl.requestFullscreen();
          } else if (typeof targetEl.webkitRequestFullscreen === 'function') {
            await targetEl.webkitRequestFullscreen();
          }
        } catch {
          // CSS fullscreen fallback remains active automatically
        }
      }
    } else {
      setIsFullscreen(false);
      const docAny = document as any;
      try {
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else if (docAny.webkitFullscreenElement && typeof docAny.webkitExitFullscreen === 'function') {
          await docAny.webkitExitFullscreen();
        }
      } catch {
        // Ignore exit error
      }
    }
  }, [isFullscreen]);

  // Heartbeat interval for session duration tracking
  useEffect(() => {
    if (!isGameReady || !gameId) return;

    const interval = setInterval(() => {
      if (gameId === 'desk_racer' || gameId === 'desk-racer') {
        AnalyticsService.trackDeskRacerHeartbeat(30);
      } else {
        AnalyticsService.trackGameHeartbeat(gameId, 30);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isGameReady, gameId]);

  // Handle postMessage from games (Standard Bridge)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Security: Only accept messages from our own iframe to prevent spoofing
      if (event.source !== iframeRef.current?.contentWindow) return;

      if (typeof event.data !== 'object' || !event.data.type || !String(event.data.type).startsWith('CG_')) return;

      const { type, data } = event.data;

      switch (type) {
        case 'CG_GAME_READY':
          setIsGameReady(true);
          setLoadingProgress(100);
          AnalyticsService.trackGameStart(gameId!, data);
          break;
        case 'CG_LOAD_PROGRESS':
          setLoadingProgress(Math.min(data?.progress || 0, 99));
          break;
        case 'CG_VIEWPORT':
          if (data && typeof data === 'object') {
            const w = Number(data.width);
            const h = Number(data.height);
            const ratio = Number(data.aspectRatio);
            setViewportHint({
              width: Number.isFinite(w) && w > 0 ? w : undefined,
              height: Number.isFinite(h) && h > 0 ? h : undefined,
              aspectRatio: Number.isFinite(ratio) && ratio > 0 ? ratio : undefined,
            });
          }
          break;
        case 'CG_GAME_OVER':
          AnalyticsService.trackGameFinish(gameId!, data);
          break;
        case 'CG_ERROR':
          setLoadError(data?.message || 'Erro no motor do jogo');
          AnalyticsService.trackGameFailure(gameId!, data?.message);
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [gameId]);

  // Simulate progress for games without standard bridge
  useEffect(() => {
    if (loading || isGameReady || loadError) return;

    const timer = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev >= 90) {
          clearInterval(timer);
          return 90;
        }
        return prev + Math.random() * 5;
      });
    }, 300);

    return () => clearInterval(timer);
  }, [loading, isGameReady, loadError]);

  useEffect(() => {
    let cancelled = false;
    const fetchGame = async () => {
      if (!gameId) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      if (loadTimeoutRef.current) {
        clearTimeout(loadTimeoutRef.current);
        loadTimeoutRef.current = null;
      }
      setLoading(true);
      setNotFound(false);
      setIsFullscreen(false);
      setLoadError(null);
      setFetchError(null);
      setLoadingProgress(0);
      setIsGameReady(false);
      setViewportHint(null);
      setIsDisplayMenuOpen(false);

      const applyGameData = (resolvedGame: PublicGameItem) => {
        setGame(resolvedGame);
        const storedMode = getStoredDisplayMode(resolvedGame.id || gameId);
        const catalogMode = resolveCatalogDisplayMode(resolvedGame?.displayMode);
        setDisplayMode(storedMode || catalogMode || 'auto');
      };

      try {
        const result = await CatalogService.getGameByIdOrSlug(gameId);
        if (cancelled) return;
        if (result.game) {
          applyGameData(result.game);
          AnalyticsService.trackGameOpen(result.game.id || gameId);

          // Load related games from catalog cache (0 extra Firestore reads when cached)
          CatalogService.getGamesCatalog()
            .then((catalogRes) => {
              if (cancelled) return;
              const others = catalogRes.items.filter((item) => item.id !== result.game!.id);
              const targetCategory = getCategorySlug(result.game!.category || '');
              others.sort((a, b) => {
                const aSame = getCategorySlug(a.category || '') === targetCategory ? 1 : 0;
                const bSame = getCategorySlug(b.category || '') === targetCategory ? 1 : 0;
                return bSame - aSame;
              });
              setRelatedGames(others.slice(0, 6));
            })
            .catch(() => {
              // Non-critical related games lookup
            });
        } else if (result.errorMessage) {
          setFetchError(result.errorMessage);
        } else {
          setGame(null);
          setNotFound(true);
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Error fetching game:', err);
        setFetchError('Não foi possível carregar este jogo no momento. Tente novamente em instantes.');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchGame();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  if (loading) {
    return (
      <div className="min-h-dvh bg-slate-950 flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <div className="w-20 h-20 border-4 border-blue-600/20 rounded-3xl animate-[spin_3s_linear_infinite]" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Gamepad2 className="w-8 h-8 text-blue-500 animate-pulse" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-white font-black uppercase tracking-[0.2em] text-sm mb-1">Cobra Games Jr</p>
          <p className="text-slate-500 font-bold text-[10px] uppercase">Inicializando Sistemas...</p>
        </div>
      </div>
    );
  }

  if (fetchError && !game) {
    return (
      <div className="min-h-dvh bg-slate-950 text-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-slate-900 border border-white/10 rounded-[2rem] p-8 space-y-5 shadow-2xl">
          <Gamepad2 className="w-12 h-12 text-blue-400 mx-auto" />
          <h2 className="text-xl font-black">Jogo temporariamente indisponível</h2>
          <p className="text-slate-400 text-sm leading-relaxed">{fetchError}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold transition-all cursor-pointer"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-bold transition-all cursor-pointer"
            >
              Voltar ao Catálogo
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !game) {
    return <NotFoundPage />;
  }

  const handleRestart = () => {
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
    setIframeKey((prev) => prev + 1);
    setIsGameReady(false);
    setLoadingProgress(0);
    setLoadError(null);
    setViewportHint(null);
  };

  const handleChangeDisplayMode = (mode: GameDisplayMode) => {
    setDisplayMode(mode);
    saveStoredDisplayMode(resolvedGameId, mode);
    setIsDisplayMenuOpen(false);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Jogue ${game.title} na COBRA GAMES JR`,
          url: window.location.href,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copiado!');
        return;
      }
      toast.error('Compartilhamento indisponível neste navegador.');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        toast.error('Não foi possível copiar o link.');
      }
    }
  };

  const handleIframeLoad = () => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    loadTimeoutRef.current = setTimeout(() => {
      if (!loadError) {
        setIsGameReady(true);
        setLoadingProgress(100);
        if (gameId) AnalyticsService.trackGameStart(gameId);
      }
    }, 1500);
  };

  const activePreset =
    GAME_DISPLAY_PRESETS.find((p) => p.value === displayMode) || GAME_DISPLAY_PRESETS[0];

  const hasPlayableIframe =
    !game.isUnderMaintenance &&
    !isGameUrlPendingPublisher(game.iframeUrl) &&
    Boolean(game.iframeUrl);

  const renderDisplayPresetMenu = (compact = false) => (
    <div ref={displayMenuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsDisplayMenuOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer ${
          compact
            ? 'px-2.5 py-1.5 text-xs bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
            : 'px-2.5 sm:px-3 py-2 text-xs font-semibold bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
        }`}
        title="Ajustar proporção e enquadramento do jogo"
        aria-label="Ajustar tela do jogo"
        aria-expanded={isDisplayMenuOpen}
      >
        <Monitor className="w-4 h-4 text-blue-400 shrink-0" />
        <span className="hidden xs:inline">{activePreset.shortLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
      </button>

      {isDisplayMenuOpen && (
        <div
          className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-slate-900/98 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-2 z-[70]"
          role="menu"
          aria-label="Opções de exibição do jogo"
        >
          <div className="px-2.5 py-1.5 mb-1 border-b border-white/5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Ajuste de Tela & Proporção
            </p>
          </div>
          <div className="max-h-[60vh] overflow-y-auto space-y-1">
            {GAME_DISPLAY_PRESETS.map((preset) => {
              const selected = preset.value === displayMode;
              return (
                <button
                  key={preset.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => handleChangeDisplayMode(preset.value)}
                  className={`w-full text-left px-3 py-2 rounded-xl flex items-start gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-600/20 text-white border border-blue-500/40'
                      : 'hover:bg-white/5 text-slate-300 border border-transparent'
                  }`}
                >
                  <div className="w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center">
                    {selected && <Check className="w-4 h-4 text-blue-400" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold leading-tight">{preset.label}</div>
                    <div className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      {preset.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const categorySlug = getCategorySlug(game.category || 'geral');
  const gamePlatforms = getGamePlatforms(game);

  return (
    <div className="min-h-dvh bg-slate-950 text-white flex flex-col overflow-x-hidden overflow-y-auto">
      {gameSeo && <SeoHead {...gameSeo} />}

      {/* Platform Toolbar */}
      <header className="h-14 sm:h-16 bg-slate-900/80 backdrop-blur-xl border-b border-white/5 px-3 sm:px-5 flex items-center justify-between gap-2 z-30 shrink-0 sticky top-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Voltar"
            className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 flex items-center justify-center overflow-hidden shrink-0 shadow-lg shadow-blue-600/20">
              {game.image ? (
                <img
                  src={game.image}
                  alt={getGameImageAlt(game)}
                  width={40}
                  height={40}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xs sm:text-sm font-bold truncate max-w-[140px] xs:max-w-[220px] sm:max-w-[320px]">
                  {game.title}
                </h1>
                {game.isUnderMaintenance && (
                  <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-[10px] font-black uppercase shrink-0">
                    Manutenção
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 uppercase tracking-tighter truncate">
                {game.category}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {hasPlayableIframe && !isFullscreen && renderDisplayPresetMenu(false)}

          {!game.isUnderMaintenance && (
            <>
              <button
                type="button"
                onClick={handleRestart}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all cursor-pointer"
                title="Reiniciar"
                aria-label="Reiniciar jogo"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all flex items-center justify-center cursor-pointer"
                title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
                aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              >
                <span key={isFullscreen ? 'min' : 'max'} className="inline-flex items-center justify-center">
                  {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all cursor-pointer"
            title="Compartilhar"
            aria-label="Compartilhar jogo"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="flex-1 flex flex-col w-full">
        {game.isUnderMaintenance ? (
          <div className="flex-1 min-h-[60dvh] flex items-center justify-center p-6 bg-slate-950">
            <div className="max-w-md w-full bg-slate-900 border border-amber-500/20 rounded-[2.5rem] p-10 text-center shadow-2xl">
              <div className="w-20 h-20 bg-amber-500/10 text-amber-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <Wrench className="w-10 h-10 animate-pulse" />
              </div>
              <h2 className="text-xl font-black text-white mb-3 uppercase tracking-tight">
                Jogo em Manutenção
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed mb-8">
                {game.maintenanceMessage ||
                  'Estamos realizando melhorias técnicas. Voltaremos em breve!'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-black text-sm transition-all active:scale-95 shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                <span>Explorar Coleção</span>
              </button>
            </div>
          </div>
        ) : isGameUrlPendingPublisher(game.iframeUrl) ? (
          <div className="flex-1 min-h-[60dvh] flex items-center justify-center p-6 bg-slate-950 text-center">
            <div className="max-w-md bg-slate-900 border border-blue-500/20 rounded-[2.5rem] p-8 sm:p-10 space-y-5 shadow-2xl">
              <Gamepad2 className="w-14 h-14 text-blue-400 mx-auto" />
              <h2 className="text-xl font-black text-white uppercase tracking-tight">
                Servidor de Jogos Pendente
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Este jogo foi publicado via pacote ZIP e aguarda a configuração da URL pública do servidor de jogos (
                <code className="text-blue-300 font-mono text-xs">VITE_PUBLISHER_API_URL</code>).
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-sm font-black transition-all cursor-pointer"
              >
                <span>Explorar Outros Jogos</span>
              </button>
            </div>
          </div>
        ) : game.iframeUrl ? (
          <div
            ref={stageWrapperRef}
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 bg-black flex flex-col w-screen h-dvh overflow-hidden'
                : 'w-full bg-black shrink-0'
            }
          >
            {isFullscreen && (
              <div className="h-11 px-3 sm:px-4 bg-slate-950/95 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 z-40">
                <div className="flex items-center gap-2 min-w-0">
                  <Gamepad2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="text-xs font-bold text-white truncate">{game.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {renderDisplayPresetMenu(true)}
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer"
                    title="Reiniciar"
                    aria-label="Reiniciar jogo"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer"
                    aria-label="Sair da tela cheia"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">Sair</span>
                  </button>
                </div>
              </div>
            )}

            <GameStageViewport
              iframeRef={iframeRef}
              iframeKey={`${gameId || 'game'}-${iframeKey}`}
              src={resolveGameIframeUrl(game.iframeUrl)}
              title={game.title}
              displayMode={displayMode}
              viewportHint={viewportHint}
              isFullscreen={isFullscreen}
              isGameReady={isGameReady}
              loadingProgress={loadingProgress}
              loadError={loadError}
              onIframeLoad={handleIframeLoad}
              onRestart={handleRestart}
            />
          </div>
        ) : (
          <div className="flex-1 min-h-[60dvh] flex items-center justify-center p-6 bg-slate-950 text-center">
            <div className="max-w-md space-y-6">
              <Gamepad2 className="w-16 h-16 text-slate-800 mx-auto" />
              <h2 className="text-2xl font-black">Aguardando Lançamento Web</h2>
              <p className="text-slate-500 text-sm">
                Este título está otimizado para dispositivos móveis nativos no momento.
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-8 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold border border-white/5 transition-all cursor-pointer"
              >
                <span>Ver outros jogos</span>
              </button>
            </div>
          </div>
        )}

        {!isFullscreen && (
          <div className="bg-slate-900/30 border-t border-white/5 p-6 sm:p-8 shrink-0">
            <div className="max-w-5xl mx-auto space-y-8">
              {/* Semantic Breadcrumb */}
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                  <li>
                    <Link to="/" className="hover:text-white transition-colors">
                      Início
                    </Link>
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                    <Link to="/categorias" className="hover:text-white transition-colors">
                      Categorias
                    </Link>
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                    <Link
                      to={`/categoria/${categorySlug}`}
                      className="hover:text-white transition-colors"
                    >
                      {game.category}
                    </Link>
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="text-slate-200 font-semibold" aria-current="page">
                      {game.title}
                    </span>
                  </li>
                </ol>
              </nav>

              <div className="flex flex-col md:flex-row justify-between gap-8">
                <div className="space-y-4 max-w-xl">
                  <h2 className="text-2xl font-black">{game.title}</h2>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    {game.description ||
                      game.stats ||
                      `Jogue ${game.title} grátis na categoria ${game.category} no Cobra Games Jr, direto no navegador ou no celular.`}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to={`/categoria/${categorySlug}`}
                      className="bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl border border-white/5 transition-colors"
                    >
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Categoria</p>
                      <p className="text-xs font-bold text-cyan-300">{game.category}</p>
                    </Link>
                    <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                      <p className="text-[10px] text-slate-500 uppercase font-bold">Plataformas</p>
                      <p className="text-xs font-bold">{gamePlatforms.join(' • ')}</p>
                    </div>
                    {game.version && (
                      <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Versão</p>
                        <p className="text-xs font-bold">v{game.version}</p>
                      </div>
                    )}
                  </div>

                  {/* Share controls for this game */}
                  <div className="pt-2 max-w-sm">
                    <GameShareButtons game={game} />
                  </div>
                </div>

                {(game.playStoreUrl || game.appStoreUrl) && (
                  <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex flex-col justify-center items-center gap-4 h-fit">
                    <p className="text-xs font-bold text-blue-400 uppercase tracking-widest text-center">
                      Melhor experiência no celular
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {game.playStoreUrl && (
                        <a
                          href={game.playStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-white text-blue-900 px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 active:scale-95 transition-all"
                        >
                          <Download className="w-4 h-4" /> Google Play
                        </a>
                      )}
                      {game.appStoreUrl && (
                        <a
                          href={game.appStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-white/10 hover:bg-white/20 text-white border border-white/10 px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 active:scale-95 transition-all"
                        >
                          <Download className="w-4 h-4" /> App Store
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Related Games (Internal Linking for SEO & Discovery) */}
              {relatedGames.length > 0 && (
                <section
                  aria-labelledby="jogos-relacionados-heading"
                  className="pt-6 border-t border-white/5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      id="jogos-relacionados-heading"
                      className="text-lg font-black text-white"
                    >
                      Jogos Relacionados
                    </h3>
                    <Link
                      to={`/categoria/${categorySlug}`}
                      className="text-xs font-bold text-cyan-400 hover:text-white transition-colors"
                    >
                      Mais jogos de {game.category} →
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {relatedGames.map((relGame) => (
                      <Link
                        key={relGame.id}
                        to={getGameCanonicalPath(relGame)}
                        className="group bg-slate-900/80 hover:bg-slate-900 border border-white/5 hover:border-blue-500/40 rounded-2xl p-4 flex items-center gap-3.5 transition-all"
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                          {relGame.image ? (
                            <img
                              src={relGame.image}
                              alt={getGameImageAlt(relGame)}
                              width={48}
                              height={48}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Gamepad2 className="w-5 h-5 text-blue-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white group-hover:text-cyan-300 truncate transition-colors">
                            {relGame.title}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {relGame.category}
                          </p>
                        </div>
                        <Play className="w-4 h-4 text-blue-400 shrink-0 opacity-70 group-hover:opacity-100" />
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* Contextual Internal Links */}
              <div className="pt-4 border-t border-white/5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="font-semibold text-slate-500">Explorar:</span>
                <Link to="/lancamentos" className="hover:text-cyan-300 transition-colors">
                  Lançamentos
                </Link>
                <span>•</span>
                <Link to="/populares" className="hover:text-cyan-300 transition-colors">
                  Mais Populares
                </Link>
                <span>•</span>
                <Link to="/recomendados" className="hover:text-cyan-300 transition-colors">
                  Recomendados
                </Link>
                <span>•</span>
                <Link to="/categorias" className="hover:text-cyan-300 transition-colors">
                  Categorias
                </Link>
                <span>•</span>
                <Link to="/guias" className="hover:text-cyan-300 transition-colors">
                  Guias e Dicas
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      {!isFullscreen && (
        <footer className="bg-slate-950 p-4 text-center border-t border-white/5 shrink-0 space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400 font-semibold">
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
            <Link to="/contato" className="hover:text-white transition-colors">
              Contato
            </Link>
            <a
              href="mailto:suportecobragamesjr@gmail.com"
              className="text-cyan-400 hover:text-white transition-colors"
            >
              Suporte: suportecobragamesjr@gmail.com
            </a>
            <Link to="/central-juridica" className="hover:text-white transition-colors">
              Central Jurídica
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
            <Link to="/regras-dos-jogos" className="hover:text-white transition-colors">
              Regras dos Jogos
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('cobra-open-privacy-preferences'))}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Preferências de Privacidade
            </button>
          </div>
          <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
            © 2026 Cobra Games Jr — Todos os direitos reservados
          </p>
        </footer>
      )}
    </div>
  );
};
