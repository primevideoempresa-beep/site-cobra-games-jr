import './lib/domSafety';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AnalyticsService } from './services/analytics';
import App from './App';
import './index.css';

import { ErrorBoundary } from './components/ErrorBoundary';

// Global chunk load / dynamic import error recovery
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason?.message || String(event.reason || '');
    if (
      reason.includes('Failed to fetch dynamically imported module') ||
      reason.includes('Importing a module script failed') ||
      reason.includes('ChunkLoadError')
    ) {
      event.preventDefault();
      const reloadedKey = 'cg_chunk_reload_attempted';
      if (!sessionStorage.getItem(reloadedKey)) {
        sessionStorage.setItem(reloadedKey, '1');
        window.location.reload();
      }
    }
  });

  window.addEventListener('error', (event) => {
    const message = event.message || '';
    if (
      message.includes('Failed to fetch dynamically imported module') ||
      message.includes('Importing a module script failed') ||
      message.includes('Loading chunk')
    ) {
      event.preventDefault();
      const reloadedKey = 'cg_chunk_reload_attempted';
      if (!sessionStorage.getItem(reloadedKey)) {
        sessionStorage.setItem(reloadedKey, '1');
        window.location.reload();
      }
    }
  });
}

const Root = () => {
  useEffect(() => {
    console.info('[Cobra Games Jr Diagnostics] Root component mounted successfully. Verifying environment & external services...');
    try {
      AnalyticsService.init().catch((err) => {
        console.warn('[Cobra Games Jr Diagnostics] Analytics initialization warning:', err);
      });
    } catch (e) {
      console.warn('[Cobra Games Jr Diagnostics] Analytics sync warning:', e);
    }
  }, []);

  console.info('[Cobra Games Jr Diagnostics] Rendering component tree inside BrowserRouter & AuthProvider...');
  return (
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  console.info('[Cobra Games Jr Diagnostics] Target #root DOM element acquired. Initiating React 18 createRoot render...');
  try {
    createRoot(rootElement).render(<Root />);
    console.info('[Cobra Games Jr Diagnostics] React root render pipeline completed successfully.');
  } catch (renderErr) {
    console.error('[Cobra Games Jr Diagnostics] CRITICAL ROOT RENDER FAILURE:', renderErr);
    rootElement.innerHTML = `<div style="background:#09090b;color:#ef4444;padding:32px;font-family:sans-serif;height:100vh;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;">
      <div style="max-width:600px;background:#18181b;border:1px solid rgba(239,68,68,0.3);border-radius:24px;padding:32px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.5);">
        <h2 style="font-size:22px;font-weight:900;color:#ffffff;margin-bottom:8px;">COBRA GAMES JR — FALHA DE RENDERIZAÇÃO</h2>
        <p style="font-size:13px;color:#a1a1aa;margin-bottom:16px;text-transform:uppercase;letter-spacing:0.05em;">Ocorreu um erro durante a montagem inicial da aplicação</p>
        <pre style="background:#000000;padding:16px;border-radius:12px;overflow:auto;font-size:11px;color:#f87171;border:1px solid #27272a;max-height:200px;">${String(renderErr)}</pre>
        <button onclick="window.location.reload()" style="margin-top:20px;width:100%;background:#ffffff;color:#000000;font-weight:bold;padding:12px;border-radius:12px;border:none;cursor:pointer;font-size:14px;">Recarregar Página</button>
      </div>
    </div>`;
  }
} else {
  console.error('[COBRA GAMES JR Diagnostics] CRITICAL: Elemento #root não foi encontrado no DOM.');
}
