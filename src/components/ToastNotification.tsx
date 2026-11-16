import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, X, Sparkles, Rocket } from 'lucide-react';

interface Toast {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'update' | 'launch';
  duration: number;
  exiting?: boolean;
}

const DEFAULT_DURATION = 6000;
let toastCounter = 0;

export const ToastNotification: React.FC = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearToastTimer = useCallback((key: string) => {
    const existing = timersRef.current.get(key);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(key);
    }
  }, []);

  const removeToast = useCallback((id: string) => {
    clearToastTimer(`auto-${id}`);
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );

    clearToastTimer(`exit-${id}`);
    const exitTimer = setTimeout(() => {
      timersRef.current.delete(`exit-${id}`);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 220);
    timersRef.current.set(`exit-${id}`, exitTimer);
  }, [clearToastTimer]);

  const addToast = useCallback((toast: Omit<Toast, 'id' | 'duration'> & { duration?: number }) => {
    toastCounter += 1;
    const id = `toast-${Date.now()}-${toastCounter}`;
    const duration = toast.duration || DEFAULT_DURATION;

    setToasts((prev) => [...prev, { ...toast, id, duration, exiting: false }]);

    const autoTimer = setTimeout(() => {
      timersRef.current.delete(`auto-${id}`);
      removeToast(id);
    }, duration);
    timersRef.current.set(`auto-${id}`, autoTimer);
  }, [removeToast]);

  useEffect(() => {
    if (isAdminRoute) {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
      setToasts([]);
      return;
    }

    const timer1 = setTimeout(() => {
      addToast({
        title: "Próximo lançamento!",
        message: "Kled 3D: Cavaleiro da Batalha chega em breve ao AI Studio!",
        type: 'launch'
      });
    }, 2000);

    const timer2 = setTimeout(() => {
      addToast({
        title: "Atualização disponível",
        message: "Cobra Pro Max Web agora com servidores globais otimizados.",
        type: 'update'
      });
    }, 5000);

    const handleShowToast = (e: CustomEvent) => {
      if (e.detail) addToast(e.detail);
    };
    window.addEventListener('show-toast', handleShowToast as EventListener);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      window.removeEventListener('show-toast', handleShowToast as EventListener);
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
    };
  }, [addToast, isAdminRoute]);

  if (isAdminRoute || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto transition-all duration-200 ease-out ${
            toast.exiting
              ? 'opacity-0 scale-90 translate-x-4'
              : 'opacity-100 scale-100 translate-x-0 animate-in slide-in-from-right-8 fade-in'
          }`}
        >
          <div
            className={`w-64 sm:w-72 rounded-xl p-2.5 shadow-xl border flex gap-2.5 items-start relative overflow-hidden ${
              toast.type === 'launch'
                ? 'bg-indigo-900 border-indigo-500 text-white'
                : toast.type === 'update'
                ? 'bg-emerald-900 border-emerald-500 text-white'
                : 'bg-slate-900 border-slate-700 text-white'
            }`}
          >
            {/* Progress bar for auto-dismiss via CSS transform */}
            <div
              className={`absolute bottom-0 left-0 right-0 h-0.5 origin-left ${
                toast.type === 'launch'
                  ? 'bg-indigo-400'
                  : toast.type === 'update'
                  ? 'bg-emerald-400'
                  : 'bg-blue-400'
              }`}
              style={{
                animation: `progress ${toast.duration}ms linear reverse forwards`
              }}
            />

            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                toast.type === 'launch'
                  ? 'bg-indigo-500 text-white'
                  : toast.type === 'update'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-blue-500 text-white'
              }`}
            >
              {toast.type === 'launch' && <Rocket className="w-3.5 h-3.5" />}
              {toast.type === 'update' && <Sparkles className="w-3.5 h-3.5" />}
              {toast.type === 'info' && <Bell className="w-3.5 h-3.5" />}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-xs mb-0.5 flex items-center gap-1.5 leading-tight">
                <span className="truncate">{toast.title}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
              </h4>
              <p className="text-[11px] text-slate-300 leading-snug">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              aria-label="Fechar notificação"
              onClick={() => removeToast(toast.id)}
              className="p-0.5 hover:bg-white/10 rounded-md transition-colors text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
