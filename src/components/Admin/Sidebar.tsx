import React from 'react';
import {
  LayoutDashboard,
  Activity,
  Users,
  Gamepad2,
  BarChart3,
  History,
  Settings,
  ShieldCheck,
  LogOut,
  ChevronRight,
  X,
  UserCog,
  FileText,
  Scale,
  Trash2,
  FolderKanban,
  Layers,
  HardDrive,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  gamesCount?: number;
  incompleteGamesCount?: number;
}

interface MenuGroup {
  label: string;
  items: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const menuGroups: MenuGroup[] = [
  {
    label: 'Painel Principal',
    items: [{ id: 'overview', label: 'Visão Geral', icon: LayoutDashboard }],
  },
  {
    label: 'Catálogo & Mídia',
    items: [
      { id: 'manage_games', label: 'Gerenciar Catálogo', icon: Gamepad2 },
      { id: 'manage_categories', label: 'Categorias', icon: FolderKanban },
      { id: 'manage_banners', label: 'Banners do Carrossel', icon: Layers },
      { id: 'media_files', label: 'Imagens & Arquivos', icon: HardDrive },
    ],
  },
  {
    label: 'Monitoramento',
    items: [
      { id: 'game_stats', label: 'Estatísticas dos Jogos', icon: BarChart3 },
      { id: 'realtime', label: 'Tempo Real', icon: Activity },
      { id: 'visitors', label: 'Visitantes', icon: Users },
      { id: 'activity', label: 'Eventos & Mensagens', icon: History },
    ],
  },
  {
    label: 'Governança & Sistema',
    items: [
      { id: 'legal_compliance', label: 'Jurídico & LGPD', icon: Scale },
      { id: 'account_deletion', label: 'Exclusão de Contas', icon: Trash2 },
      { id: 'users_permissions', label: 'Usuários & Permissões', icon: UserCog },
      { id: 'admin_logs', label: 'Logs Administrativos', icon: FileText },
      { id: 'system_test', label: 'Auditoria & Testes', icon: FlaskConical },
      { id: 'security', label: 'Segurança & 2FA', icon: ShieldCheck },
      { id: 'settings', label: 'Configurações do Site', icon: Settings },
    ],
  },
];

export const Sidebar = React.memo<SidebarProps>(
  ({ activeTab, setActiveTab, onLogout, isOpen, onClose, gamesCount, incompleteGamesCount }) => {
    return (
      <>
        {/* Mobile Overlay */}
        <div
          className={cn(
            'fixed inset-0 bg-[#020612]/75 backdrop-blur-sm z-[60] lg:hidden transition-opacity duration-300',
            isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          )}
          onClick={onClose}
        />

        <aside
          className={cn(
            'w-72 bg-[#060c1a] border-r border-slate-800/90 flex flex-col h-screen fixed left-0 top-0 z-[70] transition-transform duration-300 lg:translate-x-0 shadow-2xl shadow-black/50',
            isOpen ? 'translate-x-0' : '-translate-x-full'
          )}
          aria-label="Navegação administrativa"
        >
          {/* Brand Header */}
          <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-600/30 shrink-0">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-400 truncate">
                  Cobra Games JR
                </div>
                <div className="text-sm font-black text-white tracking-tight truncate">
                  ADMIN MASTER
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
            {menuGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        if (onClose) onClose();
                      }}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-150 group cursor-pointer text-left',
                        isActive
                          ? 'bg-gradient-to-r from-blue-600 to-cyan-600/90 text-white shadow-md shadow-blue-900/40'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <item.icon
                          className={cn(
                            'w-4 h-4 shrink-0',
                            isActive ? 'text-white' : 'text-slate-500 group-hover:text-cyan-400'
                          )}
                        />
                        <span className="font-semibold text-[13px] truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.id === 'manage_games' && typeof gamesCount === 'number' && (
                          <span
                            className={cn(
                              'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums',
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-800 text-slate-300'
                            )}
                          >
                            {gamesCount}
                          </span>
                        )}
                        {item.id === 'manage_games' &&
                          typeof incompleteGamesCount === 'number' &&
                          incompleteGamesCount > 0 && (
                            <span
                              className="w-2 h-2 rounded-full bg-amber-400"
                              title={`${incompleteGamesCount} jogo(s) com dados incompletos`}
                            />
                          )}
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/90" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Footer Links */}
          <div className="p-3 border-t border-slate-800/80 space-y-1.5 bg-[#040814]/60">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-slate-300 hover:bg-blue-600/15 hover:text-cyan-300 transition-colors text-xs font-bold"
            >
              <span>Abrir Site Público</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair do Painel</span>
            </button>
          </div>
        </aside>
      </>
    );
  }
);
