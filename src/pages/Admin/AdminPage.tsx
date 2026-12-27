import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  Mail,
  ShieldAlert,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownRight,
  FolderKanban,
  Layers,
  HardDrive,
  AlertTriangle,
  Globe,
  ExternalLink,
  Download,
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
  limit,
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
import { CategoryManager, type ManagedCategoryRecord } from './components/CategoryManager';
import { BannerManager, type Banner } from './components/BannerManager';
import { MediaFileManager } from './components/MediaFileManager';
import { SiteSettingsManager } from './components/SiteSettingsManager';
import { SeedUtility } from './components/SeedUtility';
import { SystemTest } from './components/SystemTest';
import { SecuritySettings } from './components/SecuritySettings';
import { LegalManager } from './components/LegalManager';
import { AccountDeletionManager } from './components/AccountDeletionManager';
import { SecuritySessionManager, maskEmail } from '../../lib/security';
import { analyzeGameCompleteness } from '../../lib/adminValidation';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { SeoHead } from '../../components/SeoHead';

const VALID_ADMIN_TABS = new Set([
  'overview',
  'manage_games',
  'manage_categories',
  'manage_banners',
  'media_files',
  'game_stats',
  'realtime',
  'visitors',
  'activity',
  'admin_logs',
  'legal_compliance',
  'account_deletion',
  'users_permissions',
  'system_test',
  'security',
  'settings',
]);

const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: 'Visão Geral',
    subtitle: 'Painel executivo em tempo real — Cobra Games JR (cobragamesjr.com.br)',
  },
  manage_games: {
    title: 'Gerenciar Catálogo de Jogos',
    subtitle: 'Cadastro, edição, publicação, mídia, ordem e validação do catálogo oficial',
  },
  manage_categories: {
    title: 'Categorias de Jogos',
    subtitle: 'Organize os gêneros exibidos no catálogo administrativo e no portal público',
  },
  manage_banners: {
    title: 'Banners do Carrossel',
    subtitle: 'Gerencie destaques visuais da página inicial em sincronia com o site público',
  },
  media_files: {
    title: 'Imagens & Arquivos',
    subtitle: 'Biblioteca do Firebase Storage com proteção automática contra exclusão de arquivos em uso',
  },
  game_stats: {
    title: 'Estatísticas dos Jogos',
    subtitle: 'Cliques, aberturas, retenção e desempenho por título',
  },
  realtime: {
    title: 'Monitoramento em Tempo Real',
    subtitle: 'Sessões ativas e fluxo de eventos das últimas 24 horas',
  },
  visitors: {
    title: 'Visitantes',
    subtitle: 'Histórico recente de acessos com exportação CSV segura',
  },
  activity: {
    title: 'Eventos & Mensagens',
    subtitle: 'Fluxo de telemetria e mensagens recebidas pelo formulário de contato',
  },
  admin_logs: {
    title: 'Logs Administrativos',
    subtitle: 'Auditoria persistente de operações, alertas e eventos críticos',
  },
  legal_compliance: {
    title: 'Documentos Jurídicos & LGPD',
    subtitle: 'Versionamento imutável de políticas, consentimentos e requisições LGPD',
  },
  account_deletion: {
    title: 'Exclusão de Contas (Raposa Lunar)',
    subtitle: 'Atendimento de protocolos públicos de exclusão de dados',
  },
  users_permissions: {
    title: 'Usuários & Permissões',
    subtitle: 'Controle de acesso administrativo (RBAC) e políticas de sessão',
  },
  system_test: {
    title: 'Auditoria Técnica & Diagnóstico',
    subtitle: 'Verificação ativa de regras Firestore, isolamento de rotas e proteção 2FA',
  },
  security: {
    title: 'Segurança & Autenticação 2FA',
    subtitle: 'Google Authenticator, códigos de emergência e controle de sessão',
  },
  settings: {
    title: 'Configurações do Site',
    subtitle: 'Identidade do portal oficial, sincronização de cache e infraestrutura Firebase',
  },
};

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

const DashboardCharts = lazy(() => import('./components/DashboardCharts'));

const StatCard = React.memo(
  ({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    trendValue,
    accent = 'blue',
  }: {
    title: string;
    value: number | string;
    subtitle?: string;
    icon: React.ComponentType<{ className?: string }>;
    trend?: 'up' | 'down';
    trendValue?: string;
    accent?: 'blue' | 'cyan' | 'emerald' | 'indigo';
  }) => {
    const accentStyles = {
      blue: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
      cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
      emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
      indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    }[accent];

    return (
      <div className="bg-[#0b1326] border border-slate-800 hover:border-blue-500/40 p-5 sm:p-6 rounded-2xl transition-all duration-200 shadow-lg shadow-black/20">
        <div className="flex justify-between items-start mb-4">
          <div className={`p-3 rounded-xl border ${accentStyles}`}>
            <Icon className="w-5 h-5" />
          </div>
          {trend && (
            <div
              className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                trend === 'up'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}
            >
              {trend === 'up' ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">
          {title}
        </div>
        <div className="text-3xl font-black text-white tabular-nums tracking-tight">{value}</div>
        {subtitle && <div className="text-xs text-slate-500 mt-1.5">{subtitle}</div>}
      </div>
    );
  }
);

const VisitorsTable = React.memo(({ visitorsList, onExport }: any) => (
  <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
    <div className="p-6 sm:p-8 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h3 className="text-xl font-bold text-white">Monitoramento de Visitantes</h3>
        <p className="text-xs text-slate-400 mt-1">
          Últimos 100 visitantes únicos registrados em tempo real
        </p>
      </div>
      <button
        type="button"
        onClick={onExport}
        disabled={visitorsList.length === 0}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-900/30"
      >
        <Download className="w-4 h-4" />
        <span>Exportar CSV</span>
      </button>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
            <th className="px-6 py-4 font-bold">ID Visitante</th>
            <th className="px-6 py-4 font-bold">Navegador</th>
            <th className="px-6 py-4 font-bold">Dispositivo</th>
            <th className="px-6 py-4 font-bold">Último Acesso</th>
            <th className="px-6 py-4 font-bold">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {visitorsList.length > 0 ? (
            visitorsList.map((v: any) => (
              <tr key={v.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-cyan-300 font-mono">
                  {v.id.substring(0, 8)}...
                </td>
                <td className="px-6 py-4 text-sm text-slate-300">{v.browser || 'N/A'}</td>
                <td className="px-6 py-4 text-sm text-slate-300">{v.device || 'N/A'}</td>
                <td className="px-6 py-4 text-sm text-slate-400 tabular-nums">
                  {v.lastVisit ? formatFirestoreDate(v.lastVisit, 'HH:mm (dd/MM)') : 'N/A'}
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold uppercase">
                    Ativo
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} className="px-6 py-10 text-center text-slate-500 italic text-sm">
                Nenhum visitante registrado ainda.
              </td>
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
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const activeTab = tabFromUrl && VALID_ADMIN_TABS.has(tabFromUrl) ? tabFromUrl : 'overview';

  const setActiveTab = useCallback(
    (nextTab: string) => {
      const normalized = VALID_ADMIN_TABS.has(nextTab) ? nextTab : 'overview';
      setSearchParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          if (normalized === 'overview') {
            updated.delete('tab');
          } else {
            updated.set('tab', normalized);
          }
          return updated;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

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
  const [bannersCatalog, setBannersCatalog] = useState<Banner[]>([]);
  const [managedCategories, setManagedCategories] = useState<ManagedCategoryRecord[]>([]);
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

    const sessionValidityInterval = setInterval(async () => {
      if (user?.uid && !SecuritySessionManager.isSessionValid(user.uid)) {
        toast.warning('Sessão expirada (limite máximo de 8h atingido ou inatividade).');
        await logout();
        navigate('/admin/login', { replace: true });
      }
    }, 30000);

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      clearInterval(sessionValidityInterval);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [isAdmin, user, logout, navigate]);

  const getGameName = useCallback(
    (id: string) => {
      switch (id) {
        case 'cobra_pro_max_web':
          return 'Cobra Pro Max (Web)';
        case 'cobra_pro_max_playstore':
          return 'Cobra Pro Max (GP)';
        case 'turbo_rush_3d':
          return 'Turbo Rush 3D';
        case 'desk_racer':
          return 'Desk Racer';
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
    },
    [gamesCatalog]
  );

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
          toast.warning(
            'Limite diário de leituras do Firestore atingido. Alguns dados em tempo real serão retomados após a renovação da cota.'
          );
        }
        return true;
      }
      if (fallbackToast) toast.error(fallbackToast);
      return false;
    };

    const fetchStats = async () => {
      try {
        const [viewsCountSnap, last7CountSnap, last30CountSnap, visitorsCountSnap] =
          await Promise.all([
            getCountFromServer(query(collection(db, 'events'), where('type', '==', 'page_view'))),
            getCountFromServer(
              query(
                collection(db, 'events'),
                where('timestamp', '>=', Timestamp.fromDate(subDays(new Date(), 7)))
              )
            ),
            getCountFromServer(
              query(
                collection(db, 'events'),
                where('timestamp', '>=', Timestamp.fromDate(subDays(new Date(), 30)))
              )
            ),
            getCountFromServer(collection(db, 'visitors')),
          ]);

        setStats((prev) => ({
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
        await LoggerService.logError(
          'Erro ao carregar estatísticas do painel',
          { message: err.message, code: err.code },
          'database'
        );
      }
    };

    fetchStats();

    const qVisitors = query(collection(db, 'visitors'), orderBy('lastVisit', 'desc'), limit(100));
    const unsubVisitors = onSnapshot(
      qVisitors,
      (snap) => {
        setVisitorsList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setStats((prev) => ({ ...prev, totalVisitors: Math.max(prev.totalVisitors, snap.size) }));
      },
      (err) => {
        console.error('[Admin] Erro ao monitorar visitantes:', err);
        handleQuotaWarning(err);
      }
    );

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const qActive = query(
      collection(db, 'sessions'),
      where('lastActive', '>=', Timestamp.fromDate(fiveMinutesAgo))
    );
    const unsubActive = onSnapshot(
      qActive,
      (snap) => {
        setStats((prev) => ({ ...prev, activeNow: snap.size }));
      },
      (err) => {
        console.error('[Admin] Erro ao monitorar usuários ativos:', err);
        handleQuotaWarning(err, 'Erro ao sincronizar usuários online.');
      }
    );

    const unsubGameStats = onSnapshot(
      collection(db, 'game_stats'),
      (snap) => {
        setGameStats(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.error('[Admin] Erro ao monitorar estatísticas de jogos:', err);
        handleQuotaWarning(err, 'Erro ao sincronizar dados de performance.');
      }
    );

    const qRecentEvents = query(
      collection(db, 'events'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const unsubRecentEvents = onSnapshot(
      qRecentEvents,
      (snap) => {
        setRecentEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.error('[Admin] Erro ao monitorar feed de eventos:', err);
        handleQuotaWarning(err, 'Erro ao sincronizar feed de atividades.');
      }
    );

    const twentyFourHoursAgo = subDays(new Date(), 1);
    const qEvents = query(
      collection(db, 'events'),
      where('timestamp', '>=', Timestamp.fromDate(twentyFourHoursAgo)),
      orderBy('timestamp', 'asc')
    );
    const unsubEvents = onSnapshot(
      qEvents,
      (snap) => {
        const hourCounts: Record<string, number> = {};
        for (let i = 0; i < 24; i++) {
          const d = new Date();
          d.setHours(d.getHours() - i, 0, 0, 0);
          hourCounts[format(d, 'HH:00')] = 0;
        }

        if (!snap.metadata.hasPendingWrites && snap.docChanges().length > 0) {
          snap.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const data = change.doc.data();
              if (data.type === 'game_open') {
                toast.success(`Novo Jogador: ${getGameNameRef.current(data.gameId)} foi aberto agora!`, {
                  description: 'Atividade real detectada no site.',
                  icon: <Gamepad2 className="w-5 h-5 text-cyan-400" />,
                  duration: 5000,
                });
              }
            }
          });
        }

        snap.docs.forEach((d) => {
          const ts = d.data().timestamp as Timestamp;
          if (!ts?.toDate) return;
          const hour = format(ts.toDate(), 'HH:00');
          if (hourCounts[hour] !== undefined) hourCounts[hour]++;
        });

        const data = Object.entries(hourCounts)
          .map(([time, value]) => ({ time, value }))
          .sort((a, b) => a.time.localeCompare(b.time));

        setRealtimeData(data);
        setStats((prev) => ({ ...prev, last24h: snap.size }));
      },
      (err) => {
        console.error('[Admin] Erro ao monitorar dados do gráfico:', err);
        handleQuotaWarning(err);
      }
    );

    const unsubGames = onSnapshot(
      collection(db, 'games'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setGamesCatalog(list);
        setStats((prev) => ({ ...prev, totalGames: snap.size }));
        CatalogService.syncGamesFromAdmin(list).catch(() => {});
      },
      (err) => {
        console.warn('[Admin] Erro ao monitorar catálogo de jogos:', err);
        handleQuotaWarning(err);
      }
    );

    const unsubBanners = onSnapshot(
      collection(db, 'banners'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Banner));
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setBannersCatalog(list);
        CatalogService.syncBannersFromAdmin(list).catch(() => {});
      },
      (err) => {
        console.warn('[Admin] Erro ao monitorar banners:', err);
        handleQuotaWarning(err);
      }
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ManagedCategoryRecord));
        setManagedCategories(list);
      },
      (err) => {
        console.warn('[Admin] Erro ao monitorar categorias:', err);
        handleQuotaWarning(err);
      }
    );

    const qLogs = query(collection(db, 'system_logs'), orderBy('timestamp', 'desc'), limit(100));
    const unsubLogs = onSnapshot(
      qLogs,
      (snap) => {
        setSystemLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.warn('[Admin] Erro ao monitorar logs administrativos:', err);
        handleQuotaWarning(err);
      }
    );

    const adminEmail = user?.email?.trim().toLowerCase();
    const unsubAdmins = adminEmail
      ? onSnapshot(
          doc(db, 'authorized_admins', adminEmail),
          (snap) => {
            setAdminRecords(snap.exists() ? [{ id: snap.id, ...snap.data() }] : []);
          },
          (err) => {
            console.warn('[Admin] Erro ao monitorar registro administrativo:', err);
            handleQuotaWarning(err);
          }
        )
      : () => {};

    const qMessages = query(
      collection(db, 'contact_messages'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubMessages = onSnapshot(
      qMessages,
      (snap) => {
        setContactMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.warn('[Admin] Erro ao monitorar mensagens de contato:', err);
        handleQuotaWarning(err);
      }
    );

    return () => {
      unsubVisitors();
      unsubActive();
      unsubEvents();
      unsubGameStats();
      unsubRecentEvents();
      unsubGames();
      unsubBanners();
      unsubCategories();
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

  const catalogHealth = useMemo(() => {
    let published = 0;
    let unpublished = 0;
    let maintenance = 0;
    let incomplete = 0;

    gamesCatalog.forEach((g) => {
      if (g.active === false) unpublished++;
      else published++;
      if (g.isUnderMaintenance) maintenance++;
      if (!analyzeGameCompleteness(g).isComplete) incomplete++;
    });

    return {
      total: gamesCatalog.length,
      published,
      unpublished,
      maintenance,
      incomplete,
    };
  }, [gamesCatalog]);

  const handleExportCSV = useCallback(() => {
    if (sortedVisitors.length === 0) return;

    const headers = ['ID Visitante', 'Navegador', 'Dispositivo', 'Último Acesso', 'País'];
    const rows = sortedVisitors.map((v) => [
      v.id,
      v.browser || 'Unknown',
      v.device || 'Unknown',
      v.lastVisit ? formatFirestoreDate(v.lastVisit, 'yyyy-MM-dd HH:mm') : 'N/A',
      v.country || 'Unknown',
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#040814] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#040814] flex items-center justify-center p-4">
        <div className="bg-[#0b1326] border border-slate-800 rounded-3xl p-8 max-w-sm w-full text-center space-y-4 shadow-2xl">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-black text-white">ACESSO RESTRITO</h2>
          <p className="text-slate-400 text-xs leading-relaxed">
            Área restrita. Requer autenticação do proprietário com validação de dois fatores.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/login', { replace: true })}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold py-3 rounded-xl transition-all active:scale-95 cursor-pointer text-sm shadow-lg shadow-blue-900/40"
          >
            <span>Ir para Autenticação</span>
          </button>
        </div>
      </div>
    );
  }

  const currentTabMeta = TAB_TITLES[activeTab] || {
    title: 'Painel Administrativo',
    subtitle: 'Centro de comando Cobra Games JR',
  };

  return (
    <div className="min-h-screen bg-[#040814] text-slate-100 flex flex-col lg:flex-row">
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
        gamesCount={catalogHealth.total}
        incompleteGamesCount={catalogHealth.incomplete}
      />

      <main className="flex-1 lg:ml-72 p-4 sm:p-6 md:p-8 lg:p-10 transition-all duration-300 min-w-0">
        <ErrorBoundary
          fallback={
            <div className="flex flex-col items-center justify-center h-full p-10 bg-[#0b1326] rounded-3xl border border-rose-500/30">
              <ShieldAlert className="w-12 h-12 text-rose-500 mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Erro no Módulo Administrativo</h3>
              <p className="text-slate-400 text-center max-w-md text-sm">
                Ocorreu um erro ao carregar este componente do painel. Recarregue para restabelecer a sessão.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm cursor-pointer"
              >
                <span>Recarregar Painel</span>
              </button>
            </div>
          }
        >
          <header className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-14 lg:pt-0 pb-6 border-b border-slate-800/80">
            {/* Mobile Header Bar */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#060c1a]/95 backdrop-blur-md border-b border-slate-800 z-50 flex items-center justify-between px-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <span className="text-white font-black text-sm tracking-tight">ADMIN MASTER</span>
              </div>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Abrir menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-1 leading-tight tracking-tight">
                {currentTabMeta.title}
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm">{currentTabMeta.subtitle}</p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href="https://www.cobragamesjr.com.br/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b1326] border border-slate-800 hover:border-cyan-500/40 text-xs font-semibold text-slate-300 hover:text-cyan-300 transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>cobragamesjr.com.br</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
              <div className="bg-[#0b1326] border border-slate-800 px-3.5 py-2 rounded-xl flex items-center gap-2.5">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs font-bold text-slate-200">Sincronizado</span>
              </div>
            </div>
          </header>

          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Alertas Operacionais */}
              {catalogHealth.maintenance > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl shrink-0 mt-0.5">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-amber-300 flex flex-wrap items-center gap-2">
                        <span>Modo de Manutenção Ativo no Site</span>
                        <span className="text-[10px] bg-amber-500 text-black font-black px-2 py-0.5 rounded-full uppercase">
                          {catalogHealth.maintenance}{' '}
                          {catalogHealth.maintenance === 1 ? 'jogo' : 'jogos'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        {gamesCatalog
                          .filter((g) => g.isUnderMaintenance)
                          .map((g) => g.title)
                          .join(', ')}{' '}
                        está exibindo aviso de manutenção para os visitantes.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage_games')}
                    className="w-full sm:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs rounded-xl transition-all shrink-0 cursor-pointer"
                  >
                    <span>Gerenciar no Catálogo</span>
                  </button>
                </div>
              )}

              {catalogHealth.incomplete > 0 && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 bg-blue-500/20 text-cyan-400 rounded-xl shrink-0 mt-0.5">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        {catalogHealth.incomplete}{' '}
                        {catalogHealth.incomplete === 1
                          ? 'jogo com cadastro incompleto'
                          : 'jogos com cadastro incompleto'}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Detectamos títulos sem capa, descrição curta ou sem link de jogo/loja. Use o filtro &ldquo;Incompletos&rdquo; no catálogo para corrigir.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage_games')}
                    className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shrink-0 cursor-pointer"
                  >
                    <span>Revisar Catálogo</span>
                  </button>
                </div>
              )}

              {/* KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard
                  title="Catálogo de Jogos"
                  value={catalogHealth.total}
                  subtitle={`${catalogHealth.published} publicados · ${catalogHealth.unpublished} ocultos`}
                  icon={Gamepad2}
                  accent="blue"
                />
                <StatCard
                  title="Online Agora"
                  value={stats.activeNow}
                  subtitle={`${stats.last24h} eventos nas últimas 24h`}
                  icon={Activity}
                  trend="up"
                  trendValue="Live"
                  accent="cyan"
                />
                <StatCard
                  title="Visitantes Totais"
                  value={stats.totalVisitors}
                  subtitle={`${stats.last7Days} eventos nos últimos 7 dias`}
                  icon={Users}
                  accent="indigo"
                />
                <StatCard
                  title="Visualizações"
                  value={stats.totalViews}
                  subtitle={`${stats.last30Days} eventos em 30 dias`}
                  icon={Eye}
                  accent="emerald"
                />
              </div>

              {/* Atalhos Rápidos de Gestão */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    id: 'manage_games',
                    label: 'Gerenciar Catálogo',
                    meta: `${catalogHealth.total} jogos cadastrados`,
                    icon: Gamepad2,
                    color: 'text-blue-400 bg-blue-500/15 border-blue-500/25',
                  },
                  {
                    id: 'manage_categories',
                    label: 'Categorias',
                    meta: `${managedCategories.length} gerenciadas no banco`,
                    icon: FolderKanban,
                    color: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/25',
                  },
                  {
                    id: 'manage_banners',
                    label: 'Banners do Carrossel',
                    meta: `${bannersCatalog.filter((b) => b.active).length} ativos de ${bannersCatalog.length}`,
                    icon: Layers,
                    color: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/25',
                  },
                  {
                    id: 'media_files',
                    label: 'Imagens & Arquivos',
                    meta: 'Firebase Storage seguro',
                    icon: HardDrive,
                    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className="group bg-[#0b1326] hover:bg-[#0f1a33] border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-4 flex items-center gap-3.5 text-left transition-all cursor-pointer"
                  >
                    <div className={`p-2.5 rounded-xl border shrink-0 ${item.color}`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{item.meta}</div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 shrink-0 transition-colors" />
                  </button>
                ))}
              </div>

              {/* Charts & Popularity */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#0b1326] border border-slate-800 rounded-2xl p-6 sm:p-8 min-h-[480px]">
                  <Suspense
                    fallback={
                      <div className="h-full flex items-center justify-center text-slate-500 animate-pulse font-bold uppercase tracking-widest text-xs">
                        Carregando Gráficos...
                      </div>
                    }
                  >
                    <DashboardCharts
                      data={realtimeData}
                      gameStats={gameStats}
                      gamesCatalog={gamesCatalog}
                    />
                  </Suspense>
                </div>

                <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white">Popularidade Real</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('game_stats')}
                      className="text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Ver tudo
                    </button>
                  </div>
                  <div className="space-y-4 flex-1">
                    {sortedGameStats.length > 0 ? (
                      sortedGameStats.slice(0, 7).map((game) => (
                        <div
                          key={game.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#070d1c] border border-slate-800/80 hover:border-blue-500/30 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 bg-blue-500/15 border border-blue-500/25 rounded-lg flex items-center justify-center shrink-0">
                              <Gamepad2 className="w-4 h-4 text-cyan-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {getGameName(game.id)}
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                {game.opens || 0} aberturas
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 pl-2">
                            <div className="text-sm font-black text-cyan-300 tabular-nums">
                              {game.clicks || 0}
                            </div>
                            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                              Cliques
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 text-slate-500 text-sm italic">
                        Aguardando dados de telemetria...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'manage_games' && (
            <GameManager
              sharedGames={gamesCatalog}
              sharedBanners={bannersCatalog}
              managedCategories={managedCategories}
            />
          )}

          {activeTab === 'manage_categories' && (
            <CategoryManager categories={managedCategories} games={gamesCatalog} />
          )}

          {activeTab === 'manage_banners' && (
            <BannerManager sharedBanners={bannersCatalog} sharedGames={gamesCatalog} />
          )}

          {activeTab === 'media_files' && (
            <MediaFileManager games={gamesCatalog} banners={bannersCatalog} />
          )}

          {activeTab === 'account_deletion' && <AccountDeletionManager />}

          {activeTab === 'game_stats' && (
            <div className="space-y-8">
              {selectedGameForStats ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedGameForStats(null)}
                      className="flex items-center gap-2 text-slate-400 hover:text-cyan-300 font-bold text-sm transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Voltar para Lista</span>
                    </button>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-900/40">
                        <Gamepad2 className="w-5 h-5" />
                      </div>
                      <h3 className="text-xl font-black text-white">
                        {getGameName(selectedGameForStats.id)}
                      </h3>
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
                <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                  <div className="p-6 sm:p-8 border-b border-slate-800 flex justify-between items-center gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">Estatísticas por Jogo</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Selecione um título para análise detalhada de retenção e performance
                      </p>
                    </div>
                    <span className="text-xs text-cyan-400 uppercase tracking-widest font-bold">
                      Tempo Real
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
                          <th className="px-6 py-4 font-bold">Jogo</th>
                          <th className="px-6 py-4 font-bold">Cliques</th>
                          <th className="px-6 py-4 font-bold">Iniciados</th>
                          <th className="px-6 py-4 font-bold">Retenção D1</th>
                          <th className="px-6 py-4 font-bold text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {sortedGameStats.length > 0 ? (
                          sortedGameStats.map((game) => (
                            <tr key={game.id} className="hover:bg-slate-800/30 transition-colors group">
                              <td className="px-6 py-4 text-sm font-bold text-white flex items-center gap-3">
                                <div className="p-2 bg-blue-500/15 border border-blue-500/25 rounded-xl text-cyan-400">
                                  <Gamepad2 className="w-4 h-4" />
                                </div>
                                <span>{getGameName(game.id)}</span>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-200 font-bold tabular-nums">
                                {game.clicks || 0}
                              </td>
                              <td className="px-6 py-4 text-sm text-cyan-400 font-bold tabular-nums">
                                {game.opens || 0}
                              </td>
                              <td className="px-6 py-4 text-sm text-emerald-400 font-bold tabular-nums">
                                {game.retentionD1 || 0}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedGameForStats(game)}
                                  className="bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                >
                                  <span>Detalhes</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-6 py-10 text-center text-slate-500 italic text-sm">
                              Nenhuma métrica de jogo registrada ainda.
                            </td>
                          </tr>
                        )}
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
              <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="p-6 sm:p-8 border-b border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-bold text-white">Eventos & Telemetria em Tempo Real</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Fluxo completo de eventos disparados na plataforma
                    </p>
                  </div>
                  <span className="text-xs text-cyan-400 uppercase tracking-widest font-bold">
                    Últimos 50 Eventos
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
                        <th className="px-6 py-4 font-bold">Horário</th>
                        <th className="px-6 py-4 font-bold">Tipo</th>
                        <th className="px-6 py-4 font-bold">Jogo / Alvo</th>
                        <th className="px-6 py-4 font-bold">ID da Sessão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {recentEvents.length > 0 ? (
                        recentEvents.map((evt) => (
                          <tr key={evt.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                              {formatFirestoreDate(evt.timestamp, 'HH:mm:ss (dd/MM)')}
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-500/15 text-cyan-300 border border-blue-500/30 font-mono">
                                {evt.type}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-200 font-medium">
                              {evt.gameId ? getGameName(evt.gameId) : evt.page || 'N/A'}
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                              {evt.sessionId ? evt.sessionId.substring(0, 8) + '...' : 'N/A'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-slate-500 italic text-sm">
                            Nenhum evento registrado recentemente.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="p-6 sm:p-8 border-b border-slate-800 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-500/15 text-cyan-400 border border-blue-500/25">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Mensagens de Contato</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Mensagens enviadas pelo formulário público do site
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 uppercase tracking-widest font-bold tabular-nums">
                    {contactMessages.length} recebidas
                  </span>
                </div>
                <div className="divide-y divide-slate-800/60">
                  {contactMessages.length > 0 ? (
                    contactMessages.map((msg) => (
                      <div key={msg.id} className="p-6 hover:bg-slate-800/20 transition-colors space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{msg.name || 'Visitante'}</span>
                            <span className="text-xs font-mono text-cyan-300">({msg.email})</span>
                          </div>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {formatFirestoreDate(msg.createdAt, 'dd/MM/yyyy HH:mm')}
                          </span>
                        </div>
                        <p className="text-sm text-slate-300 whitespace-pre-wrap">{msg.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="px-8 py-10 text-center text-slate-500 italic text-sm">
                      Nenhuma mensagem de contato recebida ainda.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin_logs' && (
            <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-6 sm:p-8 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-500/15 border border-blue-500/25 rounded-xl text-cyan-400">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Logs Administrativos & Auditoria</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Registro persistente de ações críticas, erros e eventos de segurança
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['all', 'info', 'warn', 'error', 'critical'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLogLevelFilter(lvl)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                        logLevelFilter === lvl
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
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
                    <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
                      <th className="px-6 py-4 font-bold">Data / Hora</th>
                      <th className="px-6 py-4 font-bold">Nível</th>
                      <th className="px-6 py-4 font-bold">Categoria</th>
                      <th className="px-6 py-4 font-bold">Mensagem</th>
                      <th className="px-6 py-4 font-bold">Operador</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredLogs.length > 0 ? (
                      filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                            {formatFirestoreDate(log.timestamp, 'dd/MM HH:mm:ss')}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                log.level === 'critical' || log.level === 'error'
                                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                  : log.level === 'warn'
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              }`}
                            >
                              {log.level || 'info'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs font-mono text-cyan-300 uppercase">
                            {log.category || 'general'}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-200 max-w-md">{log.message}</td>
                          <td className="px-6 py-4 text-xs font-mono text-slate-500">
                            {log.userEmail || 'Sistema'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-8 py-12 text-center text-slate-500 italic text-sm">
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
              <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-500/15 border border-blue-500/25 rounded-2xl text-cyan-400">
                      <UserCog className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        Administradores Autorizados & Permissões (RBAC)
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Identidades verificadas com acesso ao Admin Master e regras de proteção no servidor
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevealAdminEmails((prev) => !prev)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    {revealAdminEmails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{revealAdminEmails ? 'Ocultar E-mails' : 'Revelar E-mails'}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
                        <th className="px-6 py-4 font-bold">Conta</th>
                        <th className="px-6 py-4 font-bold">Perfil (Role)</th>
                        <th className="px-6 py-4 font-bold">Vínculo UID</th>
                        <th className="px-6 py-4 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {adminRecords.length > 0 ? (
                        adminRecords.map((adm) => (
                          <tr key={adm.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-6 py-4 font-mono text-sm text-white">
                              {revealAdminEmails ? adm.id : maskEmail(adm.id)}
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-500/15 text-cyan-300 border border-blue-500/30">
                                {adm.role || 'admin'}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-mono text-xs text-slate-400">
                              {adm.uid ? `${String(adm.uid).slice(0, 10)}...` : 'Vinculado ao e-mail'}
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                  adm.verified !== false
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {adm.verified !== false ? 'Verificado' : 'Bloqueado'}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-slate-400 text-sm">
                            Sessão atual:{' '}
                            {revealAdminEmails ? user?.email : maskEmail(user?.email || '')} (Owner)
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Autenticação Obrigatória</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Todas as mutações administrativas no catálogo, categorias, banners, logs e APIs exigem token Firebase válido com{' '}
                    <code className="text-slate-200">email_verified = true</code> e 2FA ativo.
                  </p>
                </div>
                <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Expiração de Sessão</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Bloqueio automático após 30 minutos de inatividade e expiração absoluta da sessão a cada 8 horas, com lockout progressivo anti-bruteforce.
                  </p>
                </div>
                <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Proteção Server-Side</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Regras estritas do Firestore e Storage impedem escalonamento de privilégios ou exclusões indevidas por visitantes.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'realtime' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <StatCard
                  title="Usuários Ativos Agora"
                  value={stats.activeNow}
                  icon={Activity}
                  trend="up"
                  trendValue="Live"
                  accent="cyan"
                />
                <StatCard
                  title="Acessos nas Últimas 24h"
                  value={stats.last24h}
                  icon={TrendingUp}
                  accent="blue"
                />
              </div>
              <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 sm:p-8 min-h-[420px]">
                <Suspense
                  fallback={
                    <div className="h-full flex items-center justify-center text-slate-500 animate-pulse font-bold uppercase tracking-widest text-xs">
                      Carregando Gráficos...
                    </div>
                  }
                >
                  <DashboardCharts
                    data={realtimeData}
                    gameStats={gameStats}
                    gamesCatalog={gamesCatalog}
                  />
                </Suspense>
              </div>
            </div>
          )}

          {activeTab === 'legal_compliance' && <LegalManager />}

          {activeTab === 'system_test' && <SystemTest />}

          {activeTab === 'security' && (
            <div className="space-y-8">
              <SecuritySettings />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              <SiteSettingsManager />
              <div className="pt-2">
                <SeedUtility />
              </div>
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
