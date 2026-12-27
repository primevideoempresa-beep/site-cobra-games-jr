import React, { useCallback, useMemo } from 'react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { Clock, BarChart3 } from 'lucide-react';

interface DashboardChartsProps {
  data: any[];
  gameStats: any[];
  gamesCatalog?: Array<{ id: string; title?: string }>;
}

const DashboardCharts: React.FC<DashboardChartsProps> = ({ data, gameStats, gamesCatalog = [] }) => {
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

  const chartData = useMemo(() => {
    return gameStats
      .map((game) => ({
        name: getGameName(game.id),
        Cliques: game.clicks || 0,
        Aberturas: game.opens || 0,
      }))
      .sort((a, b) => b.Cliques - a.Cliques)
      .slice(0, 12);
  }, [gameStats, getGameName]);

  const deskRacerData = useMemo(() => {
    return gameStats.find((g) => g.id === 'desk_racer') || null;
  }, [gameStats]);

  const deskRacerFunnelData = useMemo(() => {
    if (!deskRacerData) return [];
    return [
      { etapa: 'Aberturas', total: deskRacerData.opens || 0 },
      { etapa: 'Inícios', total: deskRacerData.racesStarted || 0 },
      { etapa: 'Voltas', total: deskRacerData.lapsCompleted || 0 },
      { etapa: 'Finalizadas', total: deskRacerData.racesCompleted || 0 },
      { etapa: 'Replays', total: deskRacerData.replaysCount || 0 },
    ];
  }, [deskRacerData]);

  return (
    <div className="space-y-10">
      {/* Access Flow over time */}
      <div>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <span>Fluxo de Acessos</span>
          </h3>
          <span className="text-[11px] text-slate-400 uppercase tracking-widest font-bold">
            Últimas 24 horas
          </span>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="cobraFlowGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                interval={3}
              />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#060c1a',
                  border: '1px solid #1e3a5f',
                  borderRadius: '12px',
                  color: '#f8fafc',
                }}
                itemStyle={{ color: '#22d3ee' }}
              />
              <Area
                type="monotone"
                dataKey="value"
                name="Eventos"
                stroke="#22d3ee"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cobraFlowGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Game Performance comparison */}
      <div>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <span>Performance por Jogo</span>
          </h3>
          <span className="text-[11px] text-slate-400 uppercase tracking-widest font-bold">
            Cliques vs Aberturas
          </span>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={chartData} margin={{ top: 16, right: 20, left: 0, bottom: 52 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                angle={-25}
                textAnchor="end"
                interval={0}
              />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                contentStyle={{
                  backgroundColor: '#060c1a',
                  border: '1px solid #1e3a5f',
                  borderRadius: '12px',
                  color: '#f8fafc',
                }}
              />
              <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: '10px', fontSize: '12px' }} />
              <Bar dataKey="Cliques" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Aberturas" fill="#06B6D4" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Desk Racer Specific Behavior & Retention Metrics */}
      {deskRacerData && (
        <div className="pt-6 border-t border-slate-800">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-5">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                <span>Desk Racer — Retenção & Funil</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Métricas de engajamento capturadas em tempo real no Firestore
              </p>
            </div>
            <span className="text-[11px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1 rounded-lg">
              Telemetria Ativa
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="bg-[#060b18] border border-slate-800 p-4 rounded-2xl">
              <div className="text-[11px] text-slate-400 uppercase font-semibold mb-1">Corridas</div>
              <div className="text-2xl font-black text-white tabular-nums">{deskRacerData.racesStarted || 0}</div>
            </div>
            <div className="bg-[#060b18] border border-slate-800 p-4 rounded-2xl">
              <div className="text-[11px] text-slate-400 uppercase font-semibold mb-1">Voltas</div>
              <div className="text-2xl font-black text-cyan-400 tabular-nums">{deskRacerData.lapsCompleted || 0}</div>
            </div>
            <div className="bg-[#060b18] border border-slate-800 p-4 rounded-2xl">
              <div className="text-[11px] text-slate-400 uppercase font-semibold mb-1">Finalizadas</div>
              <div className="text-2xl font-black text-emerald-400 tabular-nums">{deskRacerData.racesCompleted || 0}</div>
            </div>
            <div className="bg-[#060b18] border border-slate-800 p-4 rounded-2xl">
              <div className="text-[11px] text-slate-400 uppercase font-semibold mb-1">Replays</div>
              <div className="text-2xl font-black text-blue-400 tabular-nums">{deskRacerData.replaysCount || 0}</div>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={deskRacerFunnelData} margin={{ top: 10, right: 20, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="etapa" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(6,182,212,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#060c1a',
                    border: '1px solid #1e3a5f',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="total" name="Total" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardCharts;
