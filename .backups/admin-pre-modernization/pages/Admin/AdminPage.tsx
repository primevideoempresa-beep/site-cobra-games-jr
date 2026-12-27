import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Sidebar } from '../../components/Admin/Sidebar';
import { 
  Users, 
  Eye, 
  EyeOff,
  Gamepad2, 
  TrendingUp, 
  Menu,
  Wrench,
  FileText,
  UserCog,
  ShieldCheck,
  CheckCircle2,
  Mail
} from 'lucide-react';
import { 
  collection, 
  doc,
  query, 
  where, 
  getCountFromServer,
  orderBy, 
  onSnapshot,
  Timestamp,
  limit
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { isFirestoreQuotaError } from '../../lib/firestoreError';
import { CatalogService } from '../../services/catalogService';
import { subDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast, Toaster } from 'sonner';
import { LoggerService } from '../../services/logger';
import { DeskRacerAnalytics } from './components/DeskRacerAnalytics';
import { UniversalGameAnalytics } from './components/UniversalGameAnalytics';
import { GameManager } from './components/GameManager';
import { BannerManager } from './components/BannerManager';
import { SeedUtility } from './components/SeedUtility';
import { SystemTest } from './components/SystemTest';
import { SecuritySettings } from './components/SecuritySettings';
import { LegalManager } from './components/LegalManager';
import { AccountDeletionManager } from './components/AccountDeletionManager';
import { SecuritySessionManager, maskEmail } from '../../lib/security';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { SeoHead } from '../../components/SeoHead';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

function formatFirestoreDate(ts: any, pattern = 'HH:mm (dd/MM)'): string {
  if (!ts) return 'Agora';
  try {
    const date =
      typeof ts.toDate === 'function'
        ? ts.toDate()
        : typeof ts.seconds === 'number'
        ? new Date(ts.seconds * 1000)
        : ts instanceof Date
        ? ts
        : null;
    if (!date || Number.isNaN(date.getTime())) return 'N/A';
    return format(date, pattern, { locale: ptBR });
  } catch {
    return 'N/A';
  }
}

function escapeCsvCell(raw: unknown): string {
  const str = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Lazy load heavy chart components
const DashboardCharts = lazy(() => import('./components/DashboardCharts'));

import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const StatCard = React.memo(({ title, value, icon: Icon, trend, trendValue }: any) => (
  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-zinc-800 rounded-2xl">
        <Icon className="w-6 h-6 text-orange-500" />
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-sm font-medium ${trend === 'up' ? 'text-emerald-500' : 'text-red-500'}`}>
          {trend === 'up' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
          {trendValue}
        </div>
      )}
    </div>
    <div className="text-zinc-400 text-sm font-medium mb-1">{title}</div>
    <div className="text-3xl font-black text-white">{value}</div>
  </div>
));

const VisitorsTable = React.memo(({ visitorsList, onExport }: any) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
    <div className="p-8 border-b border-zinc-800 flex justify-between items-center">
      <h3 className="text-xl font-bold text-white">Monitoramento em Tempo Real</h3>
      <button 
        type="button"
        onClick={onExport}
        disabled={visitorsList.length === 0}
        className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
      >
        <span>Exportar CSV</span>
      </button>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
            <th className="px-8 py-4 font-bold">ID Visitante</th>
            <th className="px-8 py-4 font-bold">Navegador</th>
            <th className="px-8 py-4 font-bold">Dispositivo</th>
            <th className="px-8 py-4 font-bold">Último Acesso</th>
            <th className="px-8 py-4 font-bold">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/50">
          {visitorsList.length > 0 ? visitorsList.map((v: any) => (
            <tr key={v.id} className="hover:bg-zinc-800/30 transition-colors">
              <td className="px-8 py-4 text-sm font-medium text-zinc-300 font-mono">{v.id.substring(0, 8)}...</td>
              <td className="px-8 py-4 text-sm text-zinc-400">{v.browser || 'N/A'}</td>
              <td className="px-8 py-4 text-sm text-zinc-400">{v.device || 'N/A'}</td>
              <td className="px-8 py-4 text-sm text-zinc-400">
                {v.lastVisit ? formatFirestoreDate(v.lastVisit, 'HH:mm (dd/MM)') : 'N/A'}
              </td>
              <td className="px-8 py-4">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase">
                  Ativo
                </span>
              </td>
            </tr>
          )) : (
            <tr>
              <td colSpan={5} className="px-8 py-10 text-center text-zinc-600 italic">Nenhum visitante registrado ainda.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
));

export const AdminPage = () => {
  const { user, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedGameForStats, setSelectedGameForStats] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    totalVisitors: 0,
    activeNow: 0,
    totalViews: 0,
    totalGames: 0,
    last24h: 0,
    last7Days: 0,
    last30Days: 0,
  });
  const [visitorsList, setVisitorsList] = useState<any[]>([]);
  const [gameStats, setGameStats] = useState<any[]>([]);
  const [realtimeData, setRealtimeData] = useState<any[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [gamesCatalog, setGamesCatalog] = useState<any[]>([]);
  const [systemLogs, setSystemLogs] = useState<any[]>([]);
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'info' | 'warn' | 'error' | 'critical'>('all');
  const [adminRecords, setAdminRecords] = useState<any[]>([]);
  const [contactMessages, setContactMessages] = useState<any[]>([]);
  const [revealAdminEmails, setRevealAdminEmails] = useState(false);

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/admin/login', { replace: true });
    }
  }, [isAdmin, loading, navigate]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Bloqueio automático de sessão por inatividade (30 minutos) e expiração absoluta (8 horas)
  useEffect(() => {
    if (!isAdmin) return;
    let timer: ReturnType<typeof setTimeout>;
    const INACTIVITY_LIMIT_MS = 30 * 60 * 1000;

    const resetTimer = () => {
      SecuritySessionManager.recordActivity();
      clearTimeout(timer);
      timer = setTimeout(async () => {
        toast.warning('Sessão bloqueada por inatividade por motivos de segurança.');
        await logout();
        navigate('/admin/login', { replace: true });
      }, INACTIVITY_LIMIT_MS);
    };

    // Monitoramento contínuo da validade absoluta da sessão (8 horas) e inatividade
    const sessionValidityInterval = setInterval(async () => {
      if (user?.uid && !SecuritySessionManager.isSessionValid(user.uid)) {
        toast.warning('Sessão expirada (limite máximo de 8h atingido ou inatividade).');
        await logout();
        navigate('/admin/login', { replace: true });
      }
    }, 30000);

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      clearInterval(sessionValidityInterval);
      activityEvents.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [isAdmin, user, logout, navigate]);

  const getGameName = useCallback((id: string) => {
    switch(id) {
      case 'cobra_pro_max_web': return 'Cobra Pro Max (Web)';
      case 'cobra_pro_max_playstore': return 'Cobra Pro Max (GP)';
      case 'turbo_rush_3d': return 'Turbo Rush 3D';
      case 'desk_racer': return 'Desk Racer';
      default: {
        const cleanId = id.replace(/_(playstore|appstore)$/, '');
        const match = gamesCatalog.find((g) => g.id === id || g.id === cleanId);
        if (match?.title) {
          if (id.endsWith('_playstore')) return `${match.title} (GP)`;
          if (id.endsWith('_appstore')) return `${match.title} (App Store)`;
          return match.title;
        }
        return id.replace(/_/g, ' ');
      }
    }
  }, [gamesCatalog]);

  const getGameNameRef = useRef(getGameName);
  useEffect(() => {
    getGameNameRef.current = getGameName;
  }, [getGameName]);

  useEffect(() => {
    if (!isAdmin) return;
    let quotaToastShown = false;
    const handleQuotaWarning = (err: any, fallbackToast?: string) => {
      if (isFirestoreQuotaError(err)) {
        if (!quotaToastShown) {
          quotaToastShown = true;
          toast.warning('Limite diário de leituras do Firestore atingido. Alguns dados em tempo real serão retomados após a renovação da cota.');
        }
        return true;
      }
      if (fallbackToast) toast.error(fallbackToast);
      return false;
    };

    // Fetch historical aggregate event & visitor counts via server-side aggregation (minimal reads)
    const fetchStats = async () => {
      try {
        const [viewsCountSnap, last7CountSnap, last30CountSnap, visitorsCountSnap] = await Promise.all([
          getCountFromServer(query(collection(db, 'events'), where('type', '==', 'page_view'))),
          getCountFromServer(query(collection(db, 'events'), where('timestamp', '>=', Timestamp.fromDate(subDays(new Date(), 7))))),
          getCountFromServer(query(collection(db, 'events'), where('timestamp', '>=', Timestamp.fromDate(subDays(new Date(), 30))))),
          getCountFromServer(collection(db, 'visitors')),
        ]);

        setStats(prev => ({
          ...prev,
          totalViews: viewsCountSnap.data().count,
          last7Days: last7CountSnap.data().count,
          last30Days: last30CountSnap.data().count,
          totalVisitors: visitorsCountSnap.data().count,
        }));
      } catch (err: any) {
        if (isFirestoreQuotaError(err)) {
          handleQuotaWarning(err);
          return;
        }
        console.error('Error fetching dashboard stats:', err);
        await LoggerService.logError('Erro ao carregar estatísticas do painel', { 
          message: err.message, 
          code: err.code 
        }, 'database');
      }
    };

    fetchStats();

    // Real-time visitors listener (bounded to 100 most recent visitors)
    const qVisitors = query(
      collection(db, 'visitors'),
      orderBy('lastVisit', 'desc'),
      limit(100)
    );
    const unsubVisitors = onSnapshot(qVisitors, (snap) => {
      setVisitorsList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setStats(prev => ({ ...prev, totalVisitors: Math.max(prev.totalVisitors, snap.size) }));
    }, (err) => {
      console.error('[Admin] Erro ao monitorar visitantes:', err);
      handleQuotaWarning(err);
    });

    // Real-time active users
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const qActive = query(
      collection(db, 'sessions'), 
      where('lastActive', '>=', Timestamp.fromDate(fiveMinutesAgo))
    );
    
    const unsubActive = onSnapshot(qActive, (snap) => {
      setStats(prev => ({ ...prev, activeNow: snap.size }));
    }, (err) => {
      console.error('[Admin] [ERROR] Erro ao monitorar usuários ativos:', err);
      handleQuotaWarning(err, 'Erro ao sincronizar usuários online.');
    });

    // Real-time game stats listener
    const unsubGameStats = onSnapshot(collection(db, 'game_stats'), (snap) => {
      setGameStats(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.error('[Admin] [ERROR] Erro ao monitorar estatísticas de jogos:', err);
      handleQuotaWarning(err, 'Erro ao sincronizar dados de performance.');
    });

    // Real-time recent events listener (50 most recent events)
    const qRecentEvents = query(
      collection(db, 'events'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const unsubRecentEvents = onSnapshot(qRecentEvents, (snap) => {
      setRecentEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.error('[Admin] [ERROR] Erro ao monitorar feed de eventos:', err);
      handleQuotaWarning(err, 'Erro ao sincronizar feed de atividades.');
    });

    // Real-time chart data (last 24h)
    const twentyFourHoursAgo = subDays(new Date(), 1);
    const qEvents = query(
      collection(db, 'events'),
      where('timestamp', '>=', Timestamp.fromDate(twentyFourHoursAgo)),
      orderBy('timestamp', 'asc')
    );

    const unsubEvents = onSnapshot(qEvents, (snap) => {
      const hourCounts: Record<string, number> = {};
      for (let i = 0; i < 24; i++) {
        const d = new Date();
        d.setHours(d.getHours() - i, 0, 0, 0);
        hourCounts[format(d, 'HH:00')] = 0;
      }

      if (!snap.metadata.hasPendingWrites && snap.docChanges().length > 0) {
        snap.docChanges().forEach((change) => {
          if (change.type === "added") {
            const data = change.doc.data();
            if (data.type === 'game_open') {
              toast.success(`Novo Jogador: ${getGameNameRef.current(data.gameId)} foi aberto agora!`, {
                description: 'Atividade real detectada no site.',
                icon: <Gamepad2 className="w-5 h-5 text-emerald-500" />,
                duration: 5000,
              });
            }
          }
        });
      }

      snap.docs.forEach(d => {
        const ts = d.data().timestamp as Timestamp;
        if (!ts?.toDate) return;
        const hour = format(ts.toDate(), 'HH:00');
        if (hourCounts[hour] !== undefined) hourCounts[hour]++;
      });

      const data = Object.entries(hourCounts)
        .map(([time, value]) => ({ time, value }))
        .sort((a, b) => a.time.localeCompare(b.time));
      
      setRealtimeData(data);
      setStats(prev => ({ ...prev, last24h: snap.size }));
    }, (err) => {
      console.error('[Admin] [ERROR] Erro ao monitorar dados do gráfico:', err);
      handleQuotaWarning(err);
    });

    // Real-time games catalog listener (maintenance alert + live totalGames counter + shared cache sync)
    const unsubGames = onSnapshot(collection(db, 'games'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setGamesCatalog(list);
      setStats(prev => ({ ...prev, totalGames: snap.size }));
      CatalogService.syncGamesFromAdmin(list).catch(() => {});
    }, (err) => {
      console.warn('[Admin] Erro ao monitorar catálogo de jogos:', err);
      handleQuotaWarning(err);
    });

    // Real-time administrative audit logs
    const qLogs = query(
      collection(db, 'system_logs'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      setSystemLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[Admin] Erro ao monitorar logs administrativos:', err);
      handleQuotaWarning(err);
    });

    // Real-time authorized admin record (reads only current admin doc, honoring Firestore allow list: if false)
    const adminEmail = user?.email?.trim().toLowerCase();
    const unsubAdmins = adminEmail
      ? onSnapshot(doc(db, 'authorized_admins', adminEmail), (snap) => {
          setAdminRecords(snap.exists() ? [{ id: snap.id, ...snap.data() }] : []);
        }, (err) => {
          console.warn('[Admin] Erro ao monitorar registro administrativo:', err);
          handleQuotaWarning(err);
        })
      : () => {};

    // Real-time contact messages list
    const qMessages = query(
      collection(db, 'contact_messages'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubMessages = onSnapshot(qMessages, (snap) => {
      setContactMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[Admin] Erro ao monitorar mensagens de contato:', err);
      handleQuotaWarning(err);
    });

    return () => {
      unsubVisitors();
      unsubActive();
      unsubEvents();
      unsubGameStats();
      unsubRecentEvents();
      unsubGames();
      unsubLogs();
      unsubAdmins();
      unsubMessages();
    };
  }, [isAdmin, user?.email]);

  const sortedVisitors = useMemo(() => {
    return [...visitorsList].sort((a, b) => (b.lastVisit?.seconds || 0) - (a.lastVisit?.seconds || 0));
  }, [visitorsList]);

  const sortedGameStats = useMemo(() => {
    return [...gameStats].sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
  }, [gameStats]);

  const filteredLogs = useMemo(() => {
    if (logLevelFilter === 'all') return systemLogs;
    return systemLogs.filter((l) => l.level === logLevelFilter);
  }, [systemLogs, logLevelFilter]);

  const handleExportCSV = useCallback(() => {
    if (sortedVisitors.length === 0) return;
    
    const headers = ['ID Visitante', 'Navegador', 'Dispositivo', 'Último Acesso', 'País'];
    const rows = sortedVisitors.map(v => [
      v.id,
      v.browser || 'Unknown',
      v.device || 'Unknown',
      v.lastVisit ? formatFirestoreDate(v.lastVisit, 'yyyy-MM-dd HH:mm') : 'N/A',
      v.country || 'Unknown'
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map(row => row.map(escapeCsvCell).join(','))
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio_visitantes_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [sortedVisitors]);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 max-w-sm w-full text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-xl font-black text-white">ACESSO RESTRITO</h2>
          <p className="text-zinc-400 text-xs leading-relaxed">
            Área restrita. Requer autenticação do proprietário com validação de dois fatores.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/login', { replace: true })}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all active:scale-95 cursor-pointer text-sm"
          >
            <span>Ir para Autenticação</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col lg:flex-row">
      <SeoHead
        title="Painel Administrativo | Cobra Games Jr"
        description="Painel administrativo restrito."
        robots="noindex, nofollow, noarchive"
      />
      <Toaster richColors position="top-right" theme="dark" />
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onLogout={logout} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      
      <main className="flex-1 lg:ml-64 p-4 sm:p-6 md:p-10 transition-all duration-300">
        <ErrorBoundary fallback={
          <div className="flex flex-col items-center justify-center h-full p-10 bg-zinc-900/50 rounded-3xl border border-red-500/20">
            <ShieldAlert className="w-12 h-12 text-red-500 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Erro no Módulo Administrativo</h3>
            <p className="text-zinc-500 text-center max-w-md">Ocorreu um erro ao carregar este componente do painel. Verifique o console para mais detalhes.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-6 px-6 py-2 bg-zinc-800 text-white rounded-xl font-bold"><span>Tentar Novamente</span></button>
          </div>
        }>
          <header className="mb-8 sm:mb-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-14 lg:pt-0">
            {/* Mobile Header Toggle */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800 z-50 flex items-center justify-between px-4">
              <h1 className="text-white font-black text-lg tracking-tight">ADMIN MASTER</h1>
              <button 
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 text-zinc-400 hover:text-white"
                aria-label="Abrir menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-1 sm:mb-2 leading-tight">
                {activeTab === 'overview' ? 'Visão Geral' : 
                 activeTab === 'account_deletion' ? 'Exclusão de Contas (Raposa Lunar)' :
                 activeTab === 'realtime' ? 'Tempo Real' : 
                 activeTab === 'visitors' ? 'Visitantes' : 
                 activeTab === 'manage_games' ? 'Gerenciar Catálogo de Jogos' :
                 activeTab === 'manage_banners' ? 'Gerenciar Banners do Carrossel' :
                 activeTab === 'game_stats' ? 'Estatísticas dos Jogos' :
                 activeTab === 'activity' ? 'Eventos & Telemetria' :
                 activeTab === 'admin_logs' ? 'Logs Administrativos' :
                 activeTab === 'legal_compliance' ? 'Documentos Jurídicos & LGPD' :
                 activeTab === 'users_permissions' ? 'Usuários & Permissões' :
                 activeTab === 'system_test' ? 'Auditoria Técnica & Diagnóstico' :
                 activeTab === 'security' ? 'Segurança & Autenticação 2FA' :
                 activeTab === 'settings' ? 'Configurações do Painel' : 'Painel Admin'}
              </h2>
              <p className="text-zinc-500">Centro de comando exclusivo: COBRA GAMES JR — ADMIN MASTER</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-2xl flex items-center gap-3">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-bold text-zinc-300">Sistema Online</span>
            </div>
          </header>

          {activeTab === 'overview' && (
            <div className="space-y-10">
              {/* Alerta de Jogos em Manutenção no Painel */}
              {gamesCatalog.some(g => g.isUnderMaintenance) && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl shrink-0 mt-0.5">
                      <Wrench className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <div className="text-base font-bold text-amber-400 flex items-center gap-2">
                        <span>Aviso: Modo de Manutenção Ativo no Site</span>
                        <span className="text-[10px] bg-amber-500 text-black font-black px-2 py-0.5 rounded-full uppercase">
                          {gamesCatalog.filter(g => g.isUnderMaintenance).length} {gamesCatalog.filter(g => g.isUnderMaintenance).length === 1 ? 'jogo' : 'jogos'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                        {gamesCatalog.filter(g => g.isUnderMaintenance).map(g => g.title).join(', ')} está com o aviso de manutenção ativado para todos os visitantes do site.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage_games')}
                    className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-black font-black text-xs rounded-xl transition-all shadow-lg shadow-amber-500/20 shrink-0 text-center"
                  >
                    <span>Gerenciar no Catálogo</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Visitantes Totais" value={stats.totalVisitors} icon={Users} />
                <StatCard title="Online Agora" value={stats.activeNow} icon={Activity} />
                <StatCard title="Total de Jogos" value={stats.totalGames} icon={Gamepad2} />
                <StatCard title="Visualizações" value={stats.totalViews} icon={Eye} trend="up" trendValue="Live" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-3xl p-8 min-h-[500px]">
                  <Suspense fallback={<div className="h-full flex items-center justify-center text-zinc-600 animate-pulse font-bold uppercase tracking-widest">Carregando Gráficos...</div>}>
                    <DashboardCharts data={realtimeData} gameStats={gameStats} gamesCatalog={gamesCatalog} />
                  </Suspense>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                  <h3 className="text-xl font-bold text-white mb-6 text-center lg:text-left">Popularidade Real</h3>
                  <div className="space-y-6">
                    {sortedGameStats.length > 0 ? sortedGameStats.map((game) => (
                      <div key={game.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center">
                            <Gamepad2 className="w-5 h-5 text-orange-500" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white truncate max-w-[120px]">{getGameName(game.id)}</div>
                            <div className="text-xs text-zinc-500">{game.opens || 0} aberturas</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-zinc-300">{game.clicks || 0}</div>
                          <div className="text-[10px] uppercase tracking-wider text-zinc-600 font-bold">Cliques</div>
                        </div>
                      </div>
                    )) : (
                      <div className="text-center py-10 text-zinc-600 text-sm italic">Aguardando dados...</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'manage_games' && <GameManager sharedGames={gamesCatalog} />}
          {activeTab === 'manage_banners' && <BannerManager />}
          {activeTab === 'account_deletion' && <AccountDeletionManager />}

          {activeTab === 'game_stats' && (
            <div className="space-y-10">
              {selectedGameForStats ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <button 
                      type="button"
                      onClick={() => setSelectedGameForStats(null)}
                      className="flex items-center gap-2 text-zinc-400 hover:text-white font-bold text-sm transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Voltar para Lista</span>
                    </button>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white">
                        <Gamepad2 className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black text-white">{getGameName(selectedGameForStats.id)}</h3>
                    </div>
                  </div>
                  
                  {selectedGameForStats.id === 'desk_racer' ? (
                    <DeskRacerAnalytics stats={selectedGameForStats} events={recentEvents} />
                  ) : (
                    <UniversalGameAnalytics 
                      game={selectedGameForStats} 
                      stats={selectedGameForStats} 
                      events={recentEvents} 
                    />
                  )}
                </div>
              ) : (
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-white">Estatísticas por Jogo</h3>
                      <p className="text-xs text-zinc-500 mt-1">Selecione um título para análise detalhada de retenção e performance</p>
                    </div>
                    <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Tempo Real</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
                          <th className="px-6 py-4 font-bold">Jogo</th>
                          <th className="px-6 py-4 font-bold">Cliques</th>
                          <th className="px-6 py-4 font-bold">Iniciados</th>
                          <th className="px-6 py-4 font-bold">Retenção D1</th>
                          <th className="px-6 py-4 font-bold text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/50">
                        {sortedGameStats.map((game) => (
                          <tr key={game.id} className="hover:bg-zinc-800/30 transition-colors group">
                            <td className="px-6 py-4 text-sm font-bold text-white flex items-center gap-3">
                              <div className="p-2 bg-zinc-800 rounded-xl text-orange-500">
                                <Gamepad2 className="w-4 h-4" />
                              </div>
                              <span>{getGameName(game.id)}</span>
                            </td>
                            <td className="px-6 py-4 text-sm text-zinc-300 font-bold">{game.clicks || 0}</td>
                            <td className="px-6 py-4 text-sm text-cyan-400 font-bold">{game.opens || 0}</td>
                            <td className="px-6 py-4 text-sm text-emerald-400 font-bold">{game.retentionD1 || 0}</td>
                            <td className="px-6 py-4 text-right">
                              <button 
                                type="button"
                                onClick={() => setSelectedGameForStats(game)}
                                className="bg-zinc-800 hover:bg-orange-500 text-zinc-400 hover:text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
                              >
                                <span>Detalhes</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'visitors' && (
            <VisitorsTable visitorsList={sortedVisitors} onExport={handleExportCSV} />
          )}

          {activeTab === 'activity' && (
            <div className="space-y-8">
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-white">Eventos & Telemetria em Tempo Real</h3>
                    <p className="text-xs text-zinc-500 mt-1">Fluxo completo de eventos disparados na plataforma</p>
                  </div>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Últimos 50 Eventos</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
                        <th className="px-8 py-4 font-bold">Horário</th>
                        <th className="px-8 py-4 font-bold">Tipo</th>
                        <th className="px-8 py-4 font-bold">Jogo / Alvo</th>
                        <th className="px-8 py-4 font-bold">ID da Sessão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {recentEvents.length > 0 ? (
                        recentEvents.map((evt) => (
                          <tr key={evt.id} className="hover:bg-zinc-800/30 transition-colors">
                            <td className="px-8 py-4 text-xs text-zinc-400 whitespace-nowrap">
                              {formatFirestoreDate(evt.timestamp, 'HH:mm:ss (dd/MM)')}
                            </td>
                            <td className="px-8 py-4">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-orange-500/10 text-orange-400 border border-orange-500/20 font-mono">
                                {evt.type}
                              </span>
                            </td>
                            <td className="px-8 py-4 text-sm text-zinc-300 font-medium">
                              {evt.gameId ? getGameName(evt.gameId) : evt.page || 'N/A'}
                            </td>
                            <td className="px-8 py-4 text-xs text-zinc-500 font-mono">
                              {evt.sessionId ? evt.sessionId.substring(0, 8) + '...' : 'N/A'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-8 py-10 text-center text-zinc-600 italic">
                            Nenhum evento registrado recentemente.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-orange-500" />
                    <div>
                      <h3 className="text-xl font-bold text-white">Mensagens de Contato</h3>
                      <p className="text-xs text-zinc-500 mt-1">Mensagens enviadas pelo formulário público do site</p>
                    </div>
                  </div>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">{contactMessages.length} recebidas</span>
                </div>
                <div className="divide-y divide-zinc-800/60">
                  {contactMessages.length > 0 ? contactMessages.map((msg) => (
                    <div key={msg.id} className="p-6 hover:bg-zinc-800/20 transition-colors space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{msg.name || 'Visitante'}</span>
                          <span className="text-xs font-mono text-zinc-400">({msg.email})</span>
                        </div>
                        <span className="text-[11px] text-zinc-500">{formatFirestoreDate(msg.createdAt, 'dd/MM/yyyy HH:mm')}</span>
                      </div>
                      <p className="text-sm text-zinc-300 whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  )) : (
                    <div className="px-8 py-10 text-center text-zinc-600 italic text-sm">
                      Nenhuma mensagem de contato recebida ainda.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin_logs' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
              <div className="p-8 border-b border-zinc-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-orange-500/10 rounded-xl text-orange-500">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Logs Administrativos & Auditoria</h3>
                    <p className="text-xs text-zinc-500 mt-1">Registro persistente de ações críticas, erros e eventos de segurança</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['all', 'info', 'warn', 'error', 'critical'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogLevelFilter(lvl)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all ${
                        logLevelFilter === lvl
                          ? 'bg-orange-500 text-white'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {lvl === 'all' ? 'Todos' : lvl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
                      <th className="px-6 py-4 font-bold">Data / Hora</th>
                      <th className="px-6 py-4 font-bold">Nível</th>
                      <th className="px-6 py-4 font-bold">Categoria</th>
                      <th className="px-6 py-4 font-bold">Mensagem</th>
                      <th className="px-6 py-4 font-bold">Operador</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {filteredLogs.length > 0 ? filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-4 text-xs text-zinc-400 whitespace-nowrap">
                          {formatFirestoreDate(log.timestamp, 'dd/MM HH:mm:ss')}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            log.level === 'critical' || log.level === 'error'
                              ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                              : log.level === 'warn'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {log.level || 'info'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-zinc-400 uppercase">{log.category || 'general'}</td>
                        <td className="px-6 py-4 text-sm text-zinc-200 max-w-md">{log.message}</td>
                        <td className="px-6 py-4 text-xs font-mono text-zinc-500">{log.userEmail || 'Sistema'}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="px-8 py-12 text-center text-zinc-600 italic">
                          Nenhum log registrado para o filtro selecionado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'users_permissions' && (
            <div className="space-y-8">
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-orange-500/10 rounded-2xl text-orange-500">
                      <UserCog className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Administradores Autorizados & Permissões (RBAC)</h3>
                      <p className="text-xs text-zinc-500 mt-1">Identidades verificadas com acesso ao Admin Master e regras de proteção no servidor</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevealAdminEmails((prev) => !prev)}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
                  >
                    {revealAdminEmails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{revealAdminEmails ? 'Ocultar E-mails' : 'Revelar E-mails'}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800">
                        <th className="px-6 py-4 font-bold">Conta</th>
                        <th className="px-6 py-4 font-bold">Perfil (Role)</th>
                        <th className="px-6 py-4 font-bold">Vínculo UID</th>
                        <th className="px-6 py-4 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50">
                      {adminRecords.length > 0 ? adminRecords.map((adm) => (
                        <tr key={adm.id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-sm text-white">
                            {revealAdminEmails ? adm.id : maskEmail(adm.id)}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-orange-500/15 text-orange-400 border border-orange-500/30">
                              {adm.role || 'admin'}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-zinc-400">
                            {adm.uid ? `${String(adm.uid).slice(0, 10)}...` : 'Vinculado ao e-mail'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                              adm.verified !== false
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-red-500/15 text-red-400 border border-red-500/30'
                            }`}>
                              <CheckCircle2 className="w-3 h-3" />
                              {adm.verified !== false ? 'Verificado' : 'Bloqueado'}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-zinc-500 text-sm">
                            Sessão atual: {revealAdminEmails ? user?.email : maskEmail(user?.email || '')} (Owner)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Autenticação Obrigatória</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Todas as mutações administrativas no catálogo, banners, logs e APIs exigem token Firebase válido com <code className="text-zinc-300">email_verified = true</code> e 2FA ativo.
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-orange-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Expiração de Sessão</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Bloqueio automático após 30 minutos de inatividade e expiração absoluta da sessão a cada 8 horas, com lockout progressivo anti-bruteforce.
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Proteção Server-Side</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Regras estritas do Firestore e middleware <code className="text-zinc-300">verifyAdmin</code> impedem escalonamento de privilégios ou exclusões indevidas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'realtime' && (
            <div className="space-y-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <StatCard title="Usuários Ativos Agora" value={stats.activeNow} icon={Activity} />
                <StatCard title="Acessos nas Últimas 24h" value={stats.last24h} icon={TrendingUp} />
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 min-h-[400px]">
                <Suspense fallback={<div className="h-full flex items-center justify-center text-zinc-600 animate-pulse font-bold uppercase tracking-widest">Carregando Gráficos...</div>}>
                  <DashboardCharts data={realtimeData} gameStats={gameStats} gamesCatalog={gamesCatalog} />
                </Suspense>
              </div>
            </div>
          )}

          {activeTab === 'legal_compliance' && <LegalManager />}

          {activeTab === 'system_test' && <SystemTest />}

          {activeTab === 'security' && (
            <div className="space-y-10">
              <SecuritySettings />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-10">
              <SecuritySettings />
              <div className="pt-6 border-t border-zinc-800">
                <SeedUtility />
              </div>
            </div>
          )}

          {!['overview', 'visitors', 'manage_games', 'manage_banners', 'game_stats', 'activity', 'admin_logs', 'legal_compliance', 'users_permissions', 'realtime', 'settings', 'security', 'system_test', 'account_deletion'].includes(activeTab) && (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center">
              <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-full mb-6">
                <Activity className="w-12 h-12 text-orange-500" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Módulo em Desenvolvimento</h3>
              <p className="text-zinc-500 max-w-sm">
                Esta seção está sendo populada com dados reais do seu projeto. 
                Em breve, você verá estatísticas detalhadas aqui.
              </p>
            </div>
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
};

const Activity = React.memo(({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
));
