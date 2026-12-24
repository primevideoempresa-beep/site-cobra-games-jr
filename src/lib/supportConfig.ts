export const SUPPORT_CONFIG = {
  name: 'Suporte Cobra Games Jr.',
  email: 'suportecobragamesjr@gmail.com',
  mailto: 'mailto:suportecobragamesjr@gmail.com',
  purpose: 'Atendimento aos usuários e visitantes da plataforma.',
  contactButtonLabel: 'Entrar em contato com o suporte',
} as const;

export interface SupportTopicItem {
  id: string;
  title: string;
  shortDescription: string;
  helpAnswer: string;
}

export const SUPPORT_TOPICS: SupportTopicItem[] = [
  {
    id: 'acesso-site',
    title: 'Problemas de acesso ao site',
    shortDescription: 'Dificuldades para abrir páginas, carregamento lento ou erro de conexão no portal.',
    helpAnswer:
      'Verifique sua conexão com a internet, atualize a página e tente limpar o cache do navegador. Caso o problema continue, envie um e-mail informando seu navegador, dispositivo e o endereço da página acessada.',
  },
  {
    id: 'execucao-jogos',
    title: 'Erros durante a execução dos jogos',
    shortDescription: 'Travamentos, tela preta, áudio ausente ou falhas ao carregar jogos no navegador.',
    helpAnswer:
      'Use o botão de reiniciar no player, mantenha o navegador atualizado e verifique se a aceleração de hardware está ativa. Se o erro persistir, informe ao suporte o nome do jogo e o modelo do seu aparelho.',
  },
  {
    id: 'downloads',
    title: 'Problemas com downloads',
    shortDescription: 'Falhas ao acessar links das lojas oficiais ou baixar nossos aplicativos móveis.',
    helpAnswer:
      'Nossos aplicativos móveis são distribuídos pelas lojas oficiais (Google Play e App Store). Caso algum link esteja indisponível ou apresente erro no download, informe o nome do jogo e a loja utilizada.',
  },
  {
    id: 'sugestoes-jogos',
    title: 'Sugestões de novos jogos',
    shortDescription: 'Ideias de novos títulos, modos de jogo, categorias ou melhorias para o catálogo.',
    helpAnswer:
      'Adoramos ouvir a comunidade! Envie sua sugestão de jogo, gênero ou recurso para o e-mail oficial do suporte contando o que você gostaria de ver no Cobra Games Jr.',
  },
  {
    id: 'denuncias',
    title: 'Denúncias de conteúdo inadequado',
    shortDescription: 'Reportar jogos, links, anúncios impróprios ou qualquer conteúdo irregular.',
    helpAnswer:
      'Caso identifique qualquer conteúdo inadequado, link suspeito ou anúncio impróprio, avise imediatamente nossa equipe enviando o link da página e uma breve descrição para análise rápida.',
  },
  {
    id: 'problemas-tecnicos',
    title: 'Problemas técnicos',
    shortDescription: 'Bugs visuais, incompatibilidades em celulares, tablets ou computadores e falhas gerais.',
    helpAnswer:
      'Descreva o comportamento encontrado, o dispositivo (computador, celular ou tablet), o sistema operacional e, se possível, como reproduzir o problema para que possamos corrigir.',
  },
  {
    id: 'duvidas-gerais',
    title: 'Dúvidas gerais sobre a plataforma',
    shortDescription: 'Informações sobre funcionamento do portal, privacidade, termos e canais oficiais.',
    helpAnswer:
      'Todos os jogos web do Cobra Games Jr podem ser jogados gratuitamente no navegador, sem necessidade de cadastro. Para qualquer outra dúvida sobre a plataforma, fale diretamente com o nosso suporte.',
  },
];

/**
 * Copies text to clipboard reliably on desktop, mobile, and tablet browsers.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below when Clipboard API is restricted in embedded/mobile contexts
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Normalizes legacy or placeholder public contact emails in legal documents
 * to the official support email without altering admin authentication code.
 */
export function normalizePublicSupportEmail(text: string): string {
  return text
    .replace(/suporte@cobragamesjr\.com/gi, SUPPORT_CONFIG.email)
    .replace(/primevideoempresa@gmail\.com/gi, SUPPORT_CONFIG.email);
}
