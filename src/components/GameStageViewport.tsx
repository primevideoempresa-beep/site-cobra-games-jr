import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { GameDisplayMode } from '../data';

export interface GameViewportHint {
  width?: number;
  height?: number;
  aspectRatio?: number;
}

export interface GameDisplayPresetOption {
  value: GameDisplayMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const GAME_DISPLAY_PRESETS: GameDisplayPresetOption[] = [
  {
    value: 'auto',
    label: 'Automático (Recomendado)',
    shortLabel: 'Auto',
    description: 'Ajusta e centraliza o jogo automaticamente mantendo a proporção',
  },
  {
    value: '16:9',
    label: 'Widescreen 16:9',
    shortLabel: '16:9',
    description: 'Ideal para jogos horizontais modernos e sinuca panorâmica',
  },
  {
    value: '16:10',
    label: 'Tela Larga 16:10',
    shortLabel: '16:10',
    description: 'Proporção confortável para mesas e jogos com barra inferior',
  },
  {
    value: '4:3',
    label: 'Clássico 4:3',
    shortLabel: '4:3',
    description: 'Ideal para jogos arcade e mesas clássicas',
  },
  {
    value: '3:2',
    label: 'Proporção 3:2',
    shortLabel: '3:2',
    description: 'Enquadramento intermediário sem cortes laterais',
  },
  {
    value: '9:16',
    label: 'Vertical Mobile 9:16',
    shortLabel: '9:16',
    description: 'Para jogos desenvolvidos em modo retrato',
  },
  {
    value: 'desktop-1280x720',
    label: 'Escala Desktop (1280×720)',
    shortLabel: '1280×720',
    description: 'Reduz proporcionalmente jogos com largura fixa HD para caber na tela',
  },
  {
    value: 'desktop-1024x768',
    label: 'Escala Clássica (1024×768)',
    shortLabel: '1024×768',
    description: 'Reduz proporcionalmente jogos 4:3 fixos para caber em qualquer dispositivo',
  },
  {
    value: 'expand',
    label: 'Expandir 100% da Área',
    shortLabel: 'Expandir',
    description: 'Ocupa todo o espaço disponível sem barras laterais',
  },
];

const ASPECT_RATIOS: Partial<Record<GameDisplayMode, number>> = {
  '16:9': 16 / 9,
  '16:10': 16 / 10,
  '4:3': 4 / 3,
  '3:2': 3 / 2,
  '9:16': 9 / 16,
};

const FIXED_BASE_DIMENSIONS: Partial<Record<GameDisplayMode, { width: number; height: number }>> = {
  'desktop-1280x720': { width: 1280, height: 720 },
  'desktop-1024x768': { width: 1024, height: 768 },
};

function fitAspectContain(ratio: number, maxW: number, maxH: number): { width: number; height: number } {
  const safeW = Math.max(1, maxW);
  const safeH = Math.max(1, maxH);
  let width = safeW;
  let height = Math.round(width / ratio);
  if (height > safeH) {
    height = safeH;
    width = Math.round(height * ratio);
  }
  return {
    width: Math.max(1, Math.min(safeW, width)),
    height: Math.max(1, Math.min(safeH, height)),
  };
}

function probeSameOriginIntrinsicSize(
  iframe: HTMLIFrameElement
): { width: number; height: number } | null {
  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !doc.documentElement || !doc.body) return null;

    const clientW = iframe.clientWidth;
    const clientH = iframe.clientHeight;
    if (clientW <= 0 || clientH <= 0) return null;

    const docEl = doc.documentElement;
    const body = doc.body;

    const docScrollW = docEl.scrollWidth;
    const docScrollH = docEl.scrollHeight;
    const bodyScrollW = body.scrollWidth;
    const bodyScrollH = body.scrollHeight;

    const widthOverflowedDoc = Math.max(docScrollW, bodyScrollW) > clientW + 4;
    const heightOverflowedDoc = Math.max(docScrollH, bodyScrollH) > clientH + 4;

    let overflowDetected = widthOverflowedDoc || heightOverflowedDoc;
    let maxW = widthOverflowedDoc ? Math.max(docScrollW, bodyScrollW) : 0;
    let maxH = heightOverflowedDoc ? Math.max(docScrollH, bodyScrollH) : 0;
    let overflowStageW = 0;
    let overflowStageH = 0;

    const candidates = doc.querySelectorAll(
      'body, canvas, #game, #game-container, #gameContainer, #stage, #pool-stage, #canvas-container, #c2canvasdiv, #phaser-example, #app, #root'
    );

    candidates.forEach((el) => {
      const win = doc.defaultView;
      const IframeHTMLElement = win?.HTMLElement;
      if (IframeHTMLElement ? !(el instanceof IframeHTMLElement) : typeof (el as any)?.getBoundingClientRect !== 'function') {
        return;
      }
      const style = win?.getComputedStyle(el);
      if (!style || style.display === 'none' || style.visibility === 'hidden') return;

      // Skip intentionally scrollable UI overlays inside responsive games
      const isScrollableOverlay =
        el !== body &&
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.clientHeight <= clientH + 2 &&
        el.clientWidth <= clientW + 2;
      if (isScrollableOverlay) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const exceedsW = rect.right > clientW + 4 || rect.width > clientW + 4;
      const exceedsH = rect.bottom > clientH + 4 || rect.height > clientH + 4;

      if (exceedsW || exceedsH) {
        overflowDetected = true;
        if (exceedsW) {
          maxW = Math.max(maxW, Math.ceil(Math.max(rect.right, rect.width)));
        }
        if (exceedsH) {
          maxH = Math.max(maxH, Math.ceil(Math.max(rect.bottom, rect.height)));
        }

        const isSizedElement =
          el !== body ||
          style.width.endsWith('px') ||
          exceedsW;
        if (isSizedElement && rect.width >= 200 && rect.height >= 200) {
          overflowStageW = Math.max(overflowStageW, Math.ceil(rect.width));
          overflowStageH = Math.max(overflowStageH, Math.ceil(rect.height));
        }
      }
    });

    if (!overflowDetected) {
      return null;
    }

    const resolvedW = maxW > 0 ? Math.max(maxW, overflowStageW) : (overflowStageW || clientW);
    const resolvedH = maxH > 0 ? Math.max(maxH, overflowStageH) : (overflowStageH || clientH);

    return {
      width: Math.max(320, Math.min(4096, resolvedW)),
      height: Math.max(240, Math.min(4096, resolvedH)),
    };
  } catch {
    // Cross-origin iframe: Same-Origin Policy blocks DOM inspection
    return null;
  }
}

export interface GameStageViewportProps {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  iframeKey: string | number;
  src: string;
  title: string;
  displayMode: GameDisplayMode;
  viewportHint?: GameViewportHint | null;
  isFullscreen: boolean;
  isGameReady: boolean;
  loadingProgress: number;
  loadError: string | null;
  onIframeLoad: () => void;
  onRestart: () => void;
}

export const GameStageViewport: React.FC<GameStageViewportProps> = ({
  iframeRef,
  iframeKey,
  src,
  title,
  displayMode,
  viewportHint,
  isFullscreen,
  isGameReady,
  loadingProgress,
  loadError,
  onIframeLoad,
  onRestart,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageBounds, setStageBounds] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [detectedSize, setDetectedSize] = useState<{ width: number; height: number } | null>(null);
  const [isCrossOrigin, setIsCrossOrigin] = useState(false);
  const probeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearProbeTimers = useCallback(() => {
    probeTimersRef.current.forEach((t) => clearTimeout(t));
    probeTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearProbeTimers();
  }, [clearProbeTimers]);

  // Reset probed intrinsic size whenever game source/key changes
  useEffect(() => {
    setDetectedSize(null);
    setIsCrossOrigin(false);
    clearProbeTimers();
  }, [iframeKey, src, clearProbeTimers]);

  // Measure exact inner available width/height of stage container using ResizeObserver
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX = parseFloat(style.paddingLeft || '0') + parseFloat(style.paddingRight || '0');
      const padY = parseFloat(style.paddingTop || '0') + parseFloat(style.paddingBottom || '0');
      const availW = Math.max(0, Math.floor(el.clientWidth - padX));
      const availH = Math.max(0, Math.floor(el.clientHeight - padY));

      setStageBounds((prev) => {
        if (prev.width === availW && prev.height === availH) return prev;
        return { width: availW, height: availH };
      });
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(el);
    }

    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [isFullscreen]);

  const runSameOriginProbe = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    try {
      const doc = iframe.contentDocument;
      if (!doc) {
        setIsCrossOrigin(true);
        return;
      }
      setIsCrossOrigin(false);

      if (displayMode !== 'auto') return;

      const measured = probeSameOriginIntrinsicSize(iframe);
      if (measured) {
        setDetectedSize((prev) => {
          if (prev && prev.width >= measured.width && prev.height >= measured.height) {
            return prev;
          }
          return measured;
        });
      }
    } catch {
      setIsCrossOrigin(true);
    }
  }, [iframeRef, displayMode]);

  // Re-probe same-origin bounds if viewport shrinks after load (require stable overflow after resize settles)
  useEffect(() => {
    if (!isGameReady || isCrossOrigin || displayMode !== 'auto' || detectedSize) return;
    if (stageBounds.width <= 0 || stageBounds.height <= 0) return;

    let confirmTimer: ReturnType<typeof setTimeout> | null = null;
    const settleTimer = setTimeout(() => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      try {
        iframe.contentWindow?.dispatchEvent(new Event('resize'));
      } catch {
        // Cross-origin
      }
      const first = probeSameOriginIntrinsicSize(iframe);
      if (!first) return;

      confirmTimer = setTimeout(() => {
        const currentIframe = iframeRef.current;
        if (!currentIframe) return;
        const second = probeSameOriginIntrinsicSize(currentIframe);
        if (second && second.width === first.width && second.height === first.height) {
          setDetectedSize(second);
        }
      }, 220);
    }, 450);

    return () => {
      clearTimeout(settleTimer);
      if (confirmTimer) clearTimeout(confirmTimer);
    };
  }, [stageBounds.width, stageBounds.height, isGameReady, isCrossOrigin, displayMode, detectedSize, iframeRef]);

  const handleLoad = useCallback(() => {
    setDetectedSize(null);
    onIframeLoad();
    clearProbeTimers();

    // Probe immediately and after dynamic engines initialize their canvases/DOM
    runSameOriginProbe();
    probeTimersRef.current = [
      setTimeout(runSameOriginProbe, 200),
      setTimeout(runSameOriginProbe, 700),
      setTimeout(runSameOriginProbe, 1600),
    ];
  }, [onIframeLoad, clearProbeTimers, runSameOriginProbe]);

  // Compute responsive geometry: logical iframe size, visual container size, and proportional scale
  const geometry = useMemo(() => {
    const availW = stageBounds.width;
    const availH = stageBounds.height;

    if (availW <= 0 || availH <= 0) {
      return {
        ready: false,
        logicalW: 0,
        logicalH: 0,
        visualW: 0,
        visualH: 0,
        scale: 1,
      };
    }

    // 1. Explicit full expansion
    if (displayMode === 'expand') {
      return {
        ready: true,
        logicalW: availW,
        logicalH: availH,
        visualW: availW,
        visualH: availH,
        scale: 1,
      };
    }

    // 2. Explicit fixed-base desktop scaling presets (1280x720, 1024x768)
    const fixedBase = FIXED_BASE_DIMENSIONS[displayMode];
    if (fixedBase) {
      const scale = Math.min(availW / fixedBase.width, availH / fixedBase.height);
      return {
        ready: true,
        logicalW: fixedBase.width,
        logicalH: fixedBase.height,
        visualW: Math.max(1, Math.floor(fixedBase.width * scale)),
        visualH: Math.max(1, Math.floor(fixedBase.height * scale)),
        scale,
      };
    }

    // 3. Explicit aspect ratio presets (16:9, 16:10, 4:3, 3:2, 9:16)
    const presetRatio = ASPECT_RATIOS[displayMode];
    if (presetRatio) {
      const fitted = fitAspectContain(presetRatio, availW, availH);
      return {
        ready: true,
        logicalW: fitted.width,
        logicalH: fitted.height,
        visualW: fitted.width,
        visualH: fitted.height,
        scale: 1,
      };
    }

    // 4. 'auto' mode:
    // 4a. Honor explicit viewport hint sent by game via postMessage (CG_VIEWPORT)
    if (viewportHint?.width && viewportHint?.height && viewportHint.width > 0 && viewportHint.height > 0) {
      const scale = Math.min(availW / viewportHint.width, availH / viewportHint.height);
      return {
        ready: true,
        logicalW: viewportHint.width,
        logicalH: viewportHint.height,
        visualW: Math.max(1, Math.floor(viewportHint.width * scale)),
        visualH: Math.max(1, Math.floor(viewportHint.height * scale)),
        scale,
      };
    }

    if (viewportHint?.aspectRatio && viewportHint.aspectRatio > 0) {
      const fitted = fitAspectContain(viewportHint.aspectRatio, availW, availH);
      return {
        ready: true,
        logicalW: fitted.width,
        logicalH: fitted.height,
        visualW: fitted.width,
        visualH: fitted.height,
        scale: 1,
      };
    }

    // 4b. Same-origin game with detected overflowing/fixed intrinsic stage
    if (detectedSize) {
      const scale = Math.min(availW / detectedSize.width, availH / detectedSize.height);
      return {
        ready: true,
        logicalW: detectedSize.width,
        logicalH: detectedSize.height,
        visualW: Math.max(1, Math.floor(detectedSize.width * scale)),
        visualH: Math.max(1, Math.floor(detectedSize.height * scale)),
        scale,
      };
    }

    // 4c. Cross-origin games on ultra-wide landscape viewports:
    // Prevent ultra-wide (>16:9) distortion that slices off the bottom of width-scaled games
    if (isCrossOrigin && availW / availH > 16 / 9) {
      const fitted = fitAspectContain(16 / 9, availW, availH);
      return {
        ready: true,
        logicalW: fitted.width,
        logicalH: fitted.height,
        visualW: fitted.width,
        visualH: fitted.height,
        scale: 1,
      };
    }

    // 4d. Fluid responsive default (fills centered stage cleanly)
    return {
      ready: true,
      logicalW: availW,
      logicalH: availH,
      visualW: availW,
      visualH: availH,
      scale: 1,
    };
  }, [stageBounds, displayMode, viewportHint, detectedSize, isCrossOrigin]);

  const useTransformScale = Math.abs(geometry.scale - 1) > 0.001;

  return (
    <div
      ref={stageRef}
      data-testid="game-stage-container"
      className={`w-full flex items-center justify-center relative bg-black ${
        isFullscreen
          ? 'flex-1 min-h-0 p-1 sm:p-2'
          : 'h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] min-h-[320px] p-2 sm:p-3 lg:p-4'
      }`}
    >
      {/* Loading Overlay */}
      {!isGameReady && !loadError && (
        <div className="absolute inset-0 z-20 bg-slate-950 flex flex-col items-center justify-center p-6">
          <div className="max-w-sm w-full space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-white uppercase tracking-widest">Carregando Jogo</h3>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-tighter">
                Preparando ativos e texturas...
              </p>
            </div>
            <div className="relative w-full h-1 bg-white/5 rounded-full overflow-hidden">
              <div
                className="absolute top-0 left-0 h-full bg-blue-500 transition-all duration-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-black text-slate-700 uppercase">
              <span>{Math.round(loadingProgress)}%</span>
              <span>Ready to Play</span>
            </div>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {loadError && (
        <div className="absolute inset-0 z-30 bg-slate-950 flex flex-col items-center justify-center p-6">
          <div className="max-w-xs w-full text-center space-y-6">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
            <h3 className="text-lg font-bold">Falha no Carregamento</h3>
            <button
              type="button"
              onClick={onRestart}
              className="w-full bg-white text-black py-4 rounded-2xl font-bold text-sm cursor-pointer"
            >
              <span>Tentar Novamente</span>
            </button>
          </div>
        </div>
      )}

      {/* Centered Proportional Game Frame */}
      <div
        data-testid="game-viewport-frame"
        className="relative overflow-hidden rounded-lg sm:rounded-xl bg-black shadow-[0_0_50px_rgba(0,0,0,0.9)] ring-1 ring-white/10 shrink-0"
        style={
          geometry.ready
            ? {
                width: `${geometry.visualW}px`,
                height: `${geometry.visualH}px`,
              }
            : {
                width: '100%',
                height: '100%',
              }
        }
      >
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src={src}
          title={title}
          className={`border-0 block transition-opacity duration-700 ${
            isGameReady ? 'opacity-100' : 'opacity-0'
          }`}
          style={
            geometry.ready
              ? {
                  width: `${geometry.logicalW}px`,
                  height: `${geometry.logicalH}px`,
                  transform: useTransformScale ? `scale(${geometry.scale})` : undefined,
                  transformOrigin: useTransformScale ? 'top left' : undefined,
                }
              : {
                  width: '100%',
                  height: '100%',
                }
          }
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
          allowFullScreen
          onLoad={handleLoad}
        />
      </div>
    </div>
  );
};
