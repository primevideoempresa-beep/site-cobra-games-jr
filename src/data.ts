export type GameDisplayMode =
  | 'auto'
  | '16:9'
  | '16:10'
  | '4:3'
  | '3:2'
  | '9:16'
  | 'desktop-1280x720'
  | 'desktop-1024x768'
  | 'expand';

export interface GameData {
  id: string;
  title: string;
  stats: string;
  category: string;
  image?: string;
  icon?: string;
  isFeatured?: boolean;
  isUnderMaintenance?: boolean;
  maintenanceMessage?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  iframeUrl?: string;
  displayMode?: GameDisplayMode;
}

export const otherGames: GameData[] = [
  {
    id: 'cobra-pro-max',
    title: 'Cobra Pro Max — Cobra Faminta',
    stats: 'Mais de 500 milhões de downloads',
    category: 'Ação',
    isFeatured: true,
    image: '/assets/aistudio/icone_d2367d66.webp',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.aistudio.cobrapromax.game',
    iframeUrl: '/cobra-pro-max.html',
    displayMode: 'auto',
  },
  {
    id: 'cobra-racing-3d',
    title: 'Cobra Racing 3D — Pistas e Velocidade',
    stats: 'Mais de 100 milhões de downloads',
    category: 'Corrida',
    isFeatured: true,
    image: '/assets/aistudio/Cole__o_Ferrari_em_Render_3D_bf4a6098.png',
    iframeUrl: '/cobraracing3d/index.html',
    displayMode: '16:9',
  },
  {
    id: 'turbo-rush',
    title: 'Turbo Rush 3D — Supercars',
    stats: 'Mais de 50 milhões de downloads',
    category: 'Corrida',
    isFeatured: true,
    image: '/assets/aistudio/Turbo_Rush__Corrida_Urbana_ao_Entardecer_8d1f0ea0.png',
    iframeUrl: '/turbo-rush.html',
    displayMode: '16:9',
  },
  {
    id: 'kled-3d',
    title: 'Kled 3D — Cavaleiro da Batalha',
    stats: 'Mais de 30 milhões de downloads',
    category: 'Aventura',
    isFeatured: false,
    image: '/assets/aistudio/screenshot_1_3c8659f5.png',
    iframeUrl: '/kled-3d.html',
    displayMode: '16:9',
  },
  {
    id: 'neon-drift',
    title: 'Neon Drift — Cyber Arcade Retro',
    stats: 'Mais de 25 milhões de downloads',
    category: 'Arcade',
    isFeatured: false,
    image: '/assets/aistudio/Controle_Gamer_Azul_Neon_3D_83c94359.png',
    iframeUrl: '/neon-drift.html',
    displayMode: '16:9',
  },
];

