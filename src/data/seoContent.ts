import { slugifyText } from '../lib/seo';

export interface CategorySeoInfo {
  slug: string;
  name: string;
  seoTitle: string;
  metaDescription: string;
  headline: string;
  intro: string;
  keywords: string[];
  matchAliases: string[];
}

export const CATEGORY_SEO_CATALOG: CategorySeoInfo[] = [
  {
    slug: 'acao',
    name: 'Ação',
    seoTitle: 'Jogos de Ação Online Grátis | Cobra Games Jr',
    metaDescription:
      'Jogue jogos de ação online grátis direto no navegador sem baixar ou no celular. Partidas rápidas, reflexos ágeis e desafios gratuitos no Cobra Games Jr.',
    headline: 'Jogos de Ação Online Grátis',
    intro:
      'Explore nossa seleção de jogos de ação para jogar grátis no navegador ou baixar no Android. Títulos rápidos, dinâmicos e preparados para rodar com fluidez em celulares, tablets e computadores.',
    keywords: [
      'jogos de ação',
      'jogos online grátis',
      'jogos para navegador',
      'jogos online sem baixar',
      'Cobra Games Jr',
    ],
    matchAliases: ['acao', 'action', 'luta', 'tiro'],
  },
  {
    slug: 'corrida',
    name: 'Corrida',
    seoTitle: 'Jogos de Corrida Online Grátis em 3D e Web | Cobra Games Jr',
    metaDescription:
      'Acelere em jogos de corrida grátis no navegador e para Android. Pistas em 3D, drift, velocidade e partidas instantâneas sem baixar no Cobra Games Jr.',
    headline: 'Jogos de Corrida Online Grátis',
    intro:
      'Sinta a velocidade em jogos de corrida gratuitos para navegador e celular. Dispute curvas precisas, supere recordes de volta e aproveite corridas leves direto na tela do seu dispositivo.',
    keywords: [
      'jogos de corrida',
      'jogos de corrida 3D',
      'jogos online grátis',
      'jogos para navegador',
      'Cobra Games Jr',
    ],
    matchAliases: ['corrida', 'racing', 'carros', 'drift', 'velocidade'],
  },
  {
    slug: 'aventura',
    name: 'Aventura',
    seoTitle: 'Jogos de Aventura Grátis Online e Android | Cobra Games Jr',
    metaDescription:
      'Descubra jogos de aventura gratuitos para jogar online sem baixar ou no Android. Explore fases, desafios criativos e mundos divertidos no Cobra Games Jr.',
    headline: 'Jogos de Aventura Grátis',
    intro:
      'Embarque em jornadas cheias de fases, obstáculos e descobertas nos jogos de aventura do Cobra Games Jr. Jogue gratuitamente pelo navegador ou baixe nossas versões oficiais para celular.',
    keywords: [
      'jogos de aventura',
      'jogos gratuitos para jogar',
      'jogos online sem baixar',
      'jogos para Android',
      'Cobra Games Jr',
    ],
    matchAliases: ['aventura', 'adventure', 'exploracao', 'plataforma'],
  },
  {
    slug: 'arcade',
    name: 'Arcade',
    seoTitle: 'Jogos Arcade Online Grátis Sem Baixar | Cobra Games Jr',
    metaDescription:
      'Divirta-se com jogos arcade gratuitos para navegador e celular. Pontuação máxima, reflexos rápidos e diversão imediata sem instalação no Cobra Games Jr.',
    headline: 'Jogos Arcade Online Grátis',
    intro:
      'Clássicos modernos de pontuação rápida e jogabilidade viciante. Os jogos arcade do Cobra Games Jr abrem instantaneamente no navegador e oferecem controles acessíveis em qualquer tela.',
    keywords: [
      'jogos arcade',
      'jogos online sem baixar',
      'jogos online grátis',
      'jogos para navegador',
      'Cobra Games Jr',
    ],
    matchAliases: ['arcade', 'classico', 'retro'],
  },
  {
    slug: 'casual',
    name: 'Casual',
    seoTitle: 'Jogos Casuais Grátis para Navegador e Celular | Cobra Games Jr',
    metaDescription:
      'Jogue jogos casuais grátis a qualquer hora no navegador ou celular. Partidas curtas, leves e gratuitas para toda a família no Cobra Games Jr.',
    headline: 'Jogos Casuais Grátis',
    intro:
      'Ideais para relaxar em partidas rápidas no celular ou computador. Nossa coleção de jogos casuais combina mecânicas simples de aprender com desafios que convidam a jogar mais uma rodada.',
    keywords: [
      'jogos casuais',
      'jogos gratuitos para jogar',
      'jogos para celular',
      'jogos para Android',
      'Cobra Games Jr',
    ],
    matchAliases: ['casual', 'hipercasual', 'familia', 'geral'],
  },
  {
    slug: '3d',
    name: '3D',
    seoTitle: 'Jogos 3D Online Grátis no Navegador | Cobra Games Jr',
    metaDescription:
      'Experimente jogos 3D leves e gratuitos diretamente no navegador com suporte a tela cheia e otimização para celular e PC no Cobra Games Jr.',
    headline: 'Jogos 3D Online Grátis',
    intro:
      'Aproveite gráficos tridimensionais otimizados para WebGL diretamente no navegador, sem precisar instalar arquivos pesados. Compatível com modo tela cheia no computador e celular.',
    keywords: [
      'jogos 3D online',
      'jogos para navegador',
      'jogos online grátis',
      'jogos online sem baixar',
      'Cobra Games Jr',
    ],
    matchAliases: ['3d', 'webgl'],
  },
];

export function resolveCategorySeoInfo(slugOrName: string): CategorySeoInfo {
  const normalized = slugifyText(slugOrName);
  const exact = CATEGORY_SEO_CATALOG.find(
    (c) => c.slug === normalized || c.matchAliases.includes(normalized)
  );
  if (exact) return exact;

  const displayName = slugOrName
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return {
    slug: normalized || 'geral',
    name: displayName || 'Jogos',
    seoTitle: `Jogos de ${displayName} Online Grátis | Cobra Games Jr`,
    metaDescription: `Descubra jogos de ${displayName.toLowerCase()} online grátis para jogar no navegador sem baixar ou no celular no Cobra Games Jr.`,
    headline: `Jogos de ${displayName} Online Grátis`,
    intro: `Confira os títulos da categoria ${displayName} disponíveis no Cobra Games Jr. Jogue diretamente no navegador ou acesse os links oficiais de download para dispositivos móveis.`,
    keywords: [
      `jogos de ${displayName.toLowerCase()}`,
      'jogos online grátis',
      'jogos para navegador',
      'Cobra Games Jr',
    ],
    matchAliases: [normalized],
  };
}

export interface EditorialGuide {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  category: string;
  categorySlug: string;
  readingTime: string;
  publishedAt: string;
  updatedAt: string;
  excerpt: string;
  keywords: string[];
  sections: Array<{
    id: string;
    heading: string;
    paragraphs: string[];
    tips?: string[];
  }>;
  relatedSlugs: string[];
}

export const EDITORIAL_GUIDES: EditorialGuide[] = [
  {
    slug: 'como-jogar-jogos-online-gratis-no-navegador-sem-baixar',
    title: 'Como jogar jogos online grátis no navegador sem baixar nada',
    seoTitle: 'Jogos Online Sem Baixar: Guia Completo no Navegador | Cobra Games Jr',
    metaDescription:
      'Aprenda como jogar jogos online grátis direto no navegador sem baixar nada no celular ou PC, com dicas de tela cheia, desempenho e segurança.',
    category: 'Guias do Portal',
    categorySlug: 'casual',
    readingTime: '4 min de leitura',
    publishedAt: '2026-12-20',
    updatedAt: '2026-12-24',
    excerpt:
      'Veja como aproveitar jogos HTML5 e 3D gratuitos no navegador sem ocupar espaço no aparelho, com carregamento rápido e controles responsivos.',
    keywords: [
      'jogos online sem baixar',
      'jogos para navegador',
      'jogos online grátis',
      'jogos gratuitos para jogar',
      'Cobra Games Jr',
    ],
    sections: [
      {
        id: 'por-que-jogar-no-navegador',
        heading: 'Por que escolher jogos online sem baixar?',
        paragraphs: [
          'Os jogos para navegador modernos utilizam HTML5 e WebGL para entregar gráficos fluidos e partidas instantâneas sem exigir downloads demorados. Isso significa que você pode testar um novo jogo em segundos, economizando armazenamento no celular ou computador.',
          'No Cobra Games Jr, cada jogo web é aberto em uma página dedicada com controles de proporção, botão de reinício rápido e opção de tela cheia para máxima imersão.',
        ],
      },
      {
        id: 'como-melhorar-desempenho',
        heading: 'Como garantir fluidez no celular e no computador',
        paragraphs: [
          'Mesmo sendo leves, alguns cuidados simples deixam o carregamento ainda mais rápido e reduzem travamentos em aparelhos mais antigos.',
        ],
        tips: [
          'Mantenha seu navegador (Chrome, Safari, Edge ou Firefox) atualizado para melhor suporte a HTML5 e WebGL.',
          'Feche abas pesadas em segundo plano antes de iniciar jogos 3D ou de corrida.',
          'Use o seletor de tela na barra superior do jogador para ajustar o enquadramento ideal para o seu monitor ou smartphone.',
          'Em celulares, ative a rotação automática quando o jogo tiver visualização panorâmica (16:9).',
        ],
      },
      {
        id: 'navegador-ou-app',
        heading: 'Quando jogar no navegador e quando baixar no Android?',
        paragraphs: [
          'Jogar no navegador é perfeito para partidas rápidas, testar novidades do portal e jogar em computadores ou tablets compartilhados. Já baixar o aplicativo oficial pela Google Play ou App Store é indicado quando você quer jogar com atalho na tela inicial e recursos nativos do dispositivo.',
          'Sempre que um título do Cobra Games Jr possuir versão oficial em loja móvel, exibimos o link verificado na própria página do jogo.',
        ],
      },
    ],
    relatedSlugs: [
      'como-ativar-tela-cheia-e-otimizar-jogos-html5-no-celular',
      'melhores-jogos-casuais-e-arcade-para-android-e-web',
    ],
  },
  {
    slug: 'dicas-jogos-de-corrida-3d-desempenho-e-controle',
    title: 'Dicas para dominar jogos de corrida 3D no navegador e no celular',
    seoTitle: 'Dicas para Jogos de Corrida 3D Online Grátis | Cobra Games Jr',
    metaDescription:
      'Melhore seu controle em curvas, largadas e tempo de volta em jogos de corrida 3D online grátis no navegador e Android com estratégias práticas.',
    category: 'Corrida',
    categorySlug: 'corrida',
    readingTime: '4 min de leitura',
    publishedAt: '2026-12-21',
    updatedAt: '2026-12-24',
    excerpt:
      'Técnicas simples de traçado, frenagem antecipada e configuração de câmera para bater seus recordes nos jogos de corrida 3D.',
    keywords: [
      'jogos de corrida',
      'jogos de corrida 3D',
      'dicas de corrida online',
      'jogos online grátis',
      'Cobra Games Jr',
    ],
    sections: [
      {
        id: 'tracado-e-curvas',
        heading: 'Domine a entrada e a saída das curvas',
        paragraphs: [
          'Em jogos de corrida arcade e 3D, a maior diferença entre um tempo comum e um recorde está na saída da curva. Em vez de manter o acelerador pressionado até bater na barreira externa, reduza ligeiramente antes do ponto de tangência para sair alinhado na reta seguinte.',
          'Observar a próxima curva com antecedência ajuda a evitar correções bruscas que reduzem a velocidade final do carro.',
        ],
      },
      {
        id: 'ajustes-tela-e-controles',
        heading: 'Ajustes que melhoram a precisão dos controles',
        paragraphs: [
          'Pequenos ajustes na forma de jogar trazem ganhos imediatos de tempo de reação em pistas rápidas.',
        ],
        tips: [
          'No computador, use as teclas direcionais ou WASD em toques curtos para corrigir o trajeto sem derrapar demais.',
          'Ative o modo tela cheia na página do jogo para eliminar distrações visuais e ampliar o campo de visão da pista.',
          'Se o jogo oferecer troca de câmera, teste a visão traseira mais aberta para antecipar obstáculos e curvas fechadas.',
        ],
      },
      {
        id: 'consistencia-voltas',
        heading: 'Priorize voltas limpas antes de arriscar atalhos',
        paragraphs: [
          'Completar voltas consistentes sem colisões quase sempre gera pontuações superiores a tentativas arriscadas. Depois de memorizar o traçado completo, avance gradualmente nos pontos de velocidade máxima.',
        ],
      },
    ],
    relatedSlugs: [
      'como-jogar-jogos-online-gratis-no-navegador-sem-baixar',
      'como-ativar-tela-cheia-e-otimizar-jogos-html5-no-celular',
    ],
  },
  {
    slug: 'melhores-jogos-casuais-e-arcade-para-android-e-web',
    title: 'Como escolher jogos gratuitos casuais e arcade para Android e navegador',
    seoTitle: 'Jogos Grátis para Android e Navegador: Guia Casual e Arcade | Cobra Games Jr',
    metaDescription:
      'Guia prático para encontrar jogos gratuitos leves para Android e navegador: critérios de jogabilidade, segurança, desempenho e diversão imediata.',
    category: 'Arcade e Casual',
    categorySlug: 'arcade',
    readingTime: '3 min de leitura',
    publishedAt: '2026-12-22',
    updatedAt: '2026-12-24',
    excerpt:
      'Saiba o que avaliar ao procurar jogos leves para celular e web, desde tempos de carregamento até fontes oficiais de download.',
    keywords: [
      'jogos para Android',
      'baixar jogos grátis',
      'jogos gratuitos para jogar',
      'jogos de ação',
      'Cobra Games Jr',
    ],
    sections: [
      {
        id: 'caracteristicas-bons-jogos-casuais',
        heading: 'O que define um bom jogo casual ou arcade',
        paragraphs: [
          'Os melhores jogos casuais e arcade combinam regras simples nos primeiros segundos com uma curva de desafio envolvente. Jogos de arena, cobras famintas, corrida rápida e ação imediata funcionam bem porque permitem partidas curtas em qualquer intervalo do dia.',
          'Outro fator decisivo é a resposta rápida dos comandos: seja no toque da tela do Android ou no mouse e teclado do computador, o personagem deve responder sem atraso.',
        ],
      },
      {
        id: 'seguranca-ao-baixar',
        heading: 'Boas práticas ao baixar jogos grátis no Android',
        paragraphs: [
          'Antes de instalar qualquer jogo no smartphone, verifique sempre a origem do download e as informações de privacidade do desenvolvedor.',
        ],
        tips: [
          'Dê preferência aos links oficiais da Google Play Store e da App Store listados nas páginas dos jogos.',
          'Verifique a política de privacidade e as permissões solicitadas pelo aplicativo.',
          'Se quiser apenas testar um estilo de jogo sem instalar, experimente primeiro os títulos disponíveis diretamente no navegador do Cobra Games Jr.',
        ],
      },
    ],
    relatedSlugs: [
      'como-jogar-jogos-online-gratis-no-navegador-sem-baixar',
      'dicas-jogos-de-corrida-3d-desempenho-e-controle',
    ],
  },
  {
    slug: 'como-ativar-tela-cheia-e-otimizar-jogos-html5-no-celular',
    title: 'Como jogar em tela cheia e melhorar o desempenho dos jogos no celular',
    seoTitle: 'Tela Cheia e Desempenho em Jogos Online no Celular | Cobra Games Jr',
    metaDescription:
      'Veja como usar tela cheia, ajustar a proporção da tela e melhorar o FPS de jogos online grátis no celular Android e iOS no Cobra Games Jr.',
    category: 'Dicas Técnicas',
    categorySlug: 'acao',
    readingTime: '3 min de leitura',
    publishedAt: '2026-12-23',
    updatedAt: '2026-12-24',
    excerpt:
      'Passo a passo para ajustar o enquadramento do jogador, evitar toques acidentais e deixar os jogos web mais rápidos no smartphone.',
    keywords: [
      'jogos para celular',
      'jogos para navegador',
      'jogos online grátis',
      'tela cheia jogos html5',
      'Cobra Games Jr',
    ],
    sections: [
      {
        id: 'ajuste-de-tela-cobra-games',
        heading: 'Usando o ajuste de proporção e tela cheia no Cobra Games Jr',
        paragraphs: [
          'Cada página de jogo no Cobra Games Jr inclui um menu de Ajuste de Tela & Proporção no topo. No modo Automático, o palco se adapta ao formato do dispositivo; se preferir, você pode escolher proporções específicas como 16:9, 9:16 ou Expandir.',
          'O botão de Tela Cheia oculta barras desnecessárias durante a partida, oferecendo mais área útil para controles de toque no celular e visão limpa no computador.',
        ],
      },
      {
        id: 'checklist-fps',
        heading: 'Checklist rápido para melhor desempenho no smartphone',
        paragraphs: [
          'Se notar queda de quadros ou lentidão ao abrir um jogo 3D ou arcade no navegador do celular, siga estes passos:',
        ],
        tips: [
          'Desative temporariamente o modo de economia extrema de bateria durante a partida, pois ele reduz a velocidade da GPU.',
          'Use o botão Reiniciar da barra superior se alternar entre retrato e paisagem durante o carregamento.',
          'Prefira conexões Wi-Fi ou 4G/5G estáveis no primeiro acesso para carregar os recursos gráficos mais rápido.',
        ],
      },
    ],
    relatedSlugs: [
      'como-jogar-jogos-online-gratis-no-navegador-sem-baixar',
      'dicas-jogos-de-corrida-3d-desempenho-e-controle',
    ],
  },
];

export function getGuideBySlug(slug?: string): EditorialGuide | undefined {
  if (!slug) return undefined;
  return EDITORIAL_GUIDES.find((g) => g.slug === slug);
}
