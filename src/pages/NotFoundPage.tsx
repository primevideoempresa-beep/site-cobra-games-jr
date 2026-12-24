import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Flame, Gamepad2, Grid, HelpCircle, Home, Sparkles } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

export const NotFoundPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title="Página não encontrada (404) | Cobra Games Jr"
        description="A página ou jogo que você procurou não foi encontrado no Cobra Games Jr. Explore nossos jogos online grátis, lançamentos e categorias."
        robots="noindex, follow"
      />

      <header className="bg-blue-900/95 border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <Gamepad2 className="w-5 h-5 text-cyan-300 shrink-0" />
            <span>COBRA GAMES JR</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Voltar ao Início</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-16">
        <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 text-center shadow-2xl space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-cyan-300 mx-auto">
            <Gamepad2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-400">
              Erro 404
            </p>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Página não encontrada
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-lg mx-auto leading-relaxed">
              O link acessado pode ter sido movido, removido ou digitado incorretamente. Você pode
              continuar jogando gratuitamente em uma das áreas abaixo:
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Página Inicial</span>
            </Link>
            <Link
              to="/lancamentos"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm border border-slate-700 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <span>Lançamentos</span>
            </Link>
          </div>

          <div className="pt-6 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-semibold">
            <Link
              to="/categorias"
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-slate-300 hover:text-white transition-colors"
            >
              <Grid className="w-3.5 h-3.5 text-cyan-400" />
              <span>Categorias</span>
            </Link>
            <Link
              to="/populares"
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-slate-300 hover:text-white transition-colors"
            >
              <Flame className="w-3.5 h-3.5 text-cyan-400" />
              <span>Populares</span>
            </Link>
            <Link
              to="/guias"
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-slate-300 hover:text-white transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Guias</span>
            </Link>
            <Link
              to="/ajuda"
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-slate-300 hover:text-white transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
              <span>Ajuda</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 py-6 px-4 text-center text-xs text-slate-500">
        © 2026 COBRA GAMES JR — Jogos Online Grátis
      </footer>
    </div>
  );
};
