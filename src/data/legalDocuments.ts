export type LegalCategory =
  | 'privacidade_lgpd'
  | 'termos_regras'
  | 'seguranca_pi'
  | 'apps_moveis';

export interface LegalSectionTable {
  headers: string[];
  rows: string[][];
}

export interface LegalSectionCallout {
  type: 'info' | 'warning' | 'notice';
  text: string;
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  table?: LegalSectionTable;
  callout?: LegalSectionCallout;
}

export interface LegalDocument {
  slug: string;
  title: string;
  shortTitle: string;
  category: LegalCategory;
  version: string;
  publishedAt: string;
  updatedAt: string;
  summary: string;
  legalBasis: string[];
  appliesTo: string;
  routePath: string;
  isExternalRoute?: boolean;
  sections: LegalSection[];
  lastChangeNote?: string;
  updatedBy?: string;
}

export interface LegalDocumentVersion {
  id: string;
  slug: string;
  title: string;
  version: string;
  publishedAt: string;
  updatedAt: string;
  summary: string;
  legalBasis: string[];
  sections: LegalSection[];
  changeNote: string;
  publishedBy: string;
  createdAt?: any;
}

export interface LegalConsentPreferences {
  consentId: string;
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  termsAccepted: boolean;
  termsVersion: string;
  privacyVersion: string;
  cookiesVersion: string;
  updatedAt: string;
  source: 'banner' | 'preferences' | 'legal_center' | 'terms_modal' | 'contact_form';
}

export type PrivacyRequestType =
  | 'confirmacao_acesso'
  | 'correcao'
  | 'exclusao'
  | 'anonimizacao_bloqueio'
  | 'portabilidade'
  | 'revogacao_consentimento'
  | 'informacao_compartilhamento'
  | 'direitos_autorais'
  | 'outro';

export type PrivacyRequestScope = 'portal_web' | 'sub_surf_app' | 'ambos';

export type PrivacyRequestStatus = 'pending' | 'in_review' | 'completed' | 'rejected';

export interface PrivacyRequestRecord {
  id?: string;
  protocol: string;
  type: PrivacyRequestType;
  scope: PrivacyRequestScope;
  fullName: string;
  email: string;
  visitorId?: string;
  details: string;
  status: PrivacyRequestStatus;
  adminNotes?: string;
  createdAt?: any;
  updatedAt?: any;
}

export const LEGAL_EFFECTIVE_DATE = '24 de dezembro de 2026';
export const LEGAL_EFFECTIVE_ISO = '2026-12-24';
export const CURRENT_LEGAL_BUNDLE_VERSION = '3.0.0';

export const LEGAL_CATEGORY_META: Record<
  LegalCategory,
  { label: string; description: string }
> = {
  privacidade_lgpd: {
    label: 'Privacidade e Proteção de Dados (LGPD)',
    description:
      'Como coletamos, utilizamos, compartilhamos, protegemos e atendemos pedidos sobre dados pessoais.'
  },
  termos_regras: {
    label: 'Termos, Contas e Regras de Uso',
    description:
      'Condições de acesso à plataforma, regras de utilização dos jogos, contas administrativas e publicidade.'
  },
  seguranca_pi: {
    label: 'Segurança e Propriedade Intelectual',
    description:
      'Controles técnicos realmente aplicados na plataforma e normas de direitos autorais e marcas.'
  },
  apps_moveis: {
    label: 'Aplicativos Móveis (Google Play)',
    description:
      'Documentos dedicados aos aplicativos móveis publicados pelo COBRA GAMES JR.'
  }
};

export const CORPORATE_IDENTIFICATION_BLOCK = {
  brand: 'COBRA GAMES JR',
  officialSite: 'https://www.cobragamesjr.com.br/',
  legalEntityName: 'COBRA GAMES JR (Operação Digital e Publicação de Jogos)',
  taxId: 'Identificação Cadastral COBRA GAMES JR',
  address: 'Aldeia nº 24, Edifício: 17 — Brasil',
  legalRepresentative: 'Direção Geral COBRA GAMES JR',
  dpoName: 'Encarregado de Proteção de Dados (DPO) — Equipe de Privacidade Cobra Games Jr',
  portalContactEmail: 'suportecobragamesjr@gmail.com',
  dpoEmail: 'suportecobragamesjr@gmail.com',
  appSupportEmail: 'suportecobragamesjr@gmail.com',
  forum: 'Comarca do domicílio do usuário consumidor / Foro Central do Brasil'
};

export const DEFAULT_LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'politica-de-privacidade',
    title: 'Política de Privacidade',
    shortTitle: 'Privacidade',
    category: 'privacidade_lgpd',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Explica de forma transparente quais dados o portal COBRA GAMES JR efetivamente coleta, armazena, compartilha e como exercer seus direitos previstos na LGPD.',
    legalBasis: ['LGPD — Lei nº 13.709/2018', 'Marco Civil da Internet — Lei nº 12.965/2014'],
    appliesTo: 'Portal Web COBRA GAMES JR (https://www.cobragamesjr.com.br/)',
    routePath: '/politica-de-privacidade',
    lastChangeNote:
      'Auditoria jurídica completa (v3.0.0): adequação integral à LGPD, transparência técnica sobre Firebase/Firestore, Google Consent Mode v2 e inclusão de campos de identificação empresarial.',
    sections: [
      {
        id: 'identificacao-controlador',
        title: '1. Identificação do Controlador e Escopo',
        paragraphs: [
          `Esta Política de Privacidade aplica-se ao portal oficial COBRA GAMES JR (${CORPORATE_IDENTIFICATION_BLOCK.officialSite}), operado sob a marca COBRA GAMES JR.`,
          'Em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD) e o Marco Civil da Internet (Lei nº 12.965/2014), apresentamos exclusivamente as práticas de tratamento de dados realmente executadas pela plataforma.'
        ],
        bullets: [
          `Razão Social / Titular: ${CORPORATE_IDENTIFICATION_BLOCK.legalEntityName}`,
          `CNPJ / Identificação Fiscal: ${CORPORATE_IDENTIFICATION_BLOCK.taxId}`,
          `Endereço: ${CORPORATE_IDENTIFICATION_BLOCK.address}`,
          `Encarregado pelo Tratamento de Dados (DPO): ${CORPORATE_IDENTIFICATION_BLOCK.dpoName}`,
          `Canal oficial de suporte e privacidade (Suporte Cobra Games Jr.): ${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}`
        ],
        callout: {
          type: 'notice',
          text: 'Para o aplicativo móvel Sub Surf (Android), existe uma Política de Privacidade específica acessível em /subsurf/politica-de-privacidade, além do canal de exclusão em /subsurf/excluir-conta.'
        }
      },
      {
        id: 'dados-coletados',
        title: '2. Quais Dados São Efetivamente Coletados',
        paragraphs: [
          'O portal web COBRA GAMES JR não exige cadastro nem criação de conta para que visitantes acessem e joguem os jogos gratuitos disponibilizados no navegador. Coletamos apenas os dados descritos abaixo, conforme a interação e as preferências escolhidas por você:'
        ],
        table: {
          headers: ['Categoria', 'Dados coletados', 'Quando ocorre / Condição'],
          rows: [
            [
              'Formulário de contato',
              'Nome (opcional), endereço de e-mail, mensagem enviada e registro da versão da política aceita.',
              'Somente quando você preenche e envia voluntariamente o formulário de contato no rodapé.'
            ],
            [
              'Canal LGPD (Solicitações do titular)',
              'Nome completo, e-mail, escopo, descrição da solicitação, protocolo gerado e, opcionalmente, identificador local do navegador.',
              'Somente quando você registra uma solicitação na Central Jurídica ou na página de exclusão.'
            ],
            [
              'Preferências de consentimento',
              'Escolhas de cookies (essenciais, medição/analytics, publicidade), status de aceite dos Termos, versões aceitas e identificador anônimo de registro.',
              'Armazenado localmente no navegador e registrado sem dados nominais para comprovação de consentimento.'
            ],
            [
              'Telemetria de navegação e jogos (Firestore e Google Analytics 4)',
              'Identificador aleatório local (cg_visitor_id / cg_session_id), navegador (userAgent), tipo de dispositivo, páginas acessadas, eventos de abertura e tempo de jogo.',
              'Ativado somente mediante seu consentimento prévio para cookies/medição analítica.'
            ],
            [
              'Dados locais do navegador (localStorage / sessionStorage)',
              'Progresso ou recordes locais de jogos (ex.: kled_3d_best), preferência de modo de tela (cg_display_mode_*), cache de catálogo e preferências de privacidade.',
              'Armazenados exclusivamente no seu próprio dispositivo para funcionamento dos jogos e da interface.'
            ],
            [
              'Acesso administrativo restrito',
              'Conta Google autenticada (nome, e-mail verificado, UID), configuração de autenticação em dois fatores (2FA) e token opcional de notificações administrativas (FCM).',
              'Exclusivo para administradores previamente autorizados no painel administrativo.'
            ]
          ]
        },
        callout: {
          type: 'info',
          text: 'Transparência sobre endereços IP: a aplicação COBRA GAMES JR não grava endereços IP de visitantes em seu banco de dados Cloud Firestore. Contudo, provedores de hospedagem, CDN e terceiros (como Vercel e Google) podem registrar logs técnicos de conexão em sua própria infraestrutura, conforme suas respectivas políticas.'
        }
      },
      {
        id: 'finalidades-bases-legais',
        title: '3. Finalidades e Bases Legais (LGPD — Art. 7º)',
        paragraphs: [
          'Cada tratamento de dados realizado no portal vincula-se a uma finalidade específica e a uma base legal prevista no art. 7º da LGPD:'
        ],
        bullets: [
          'Consentimento do titular (art. 7º, I): ativação de métricas analíticas (Google Analytics 4, Firebase Analytics e telemetria de eventos no Firestore) e exibição de anúncios personalizados (Google AdSense), mediante escolha livre e não pré-marcada.',
          'Execução de procedimentos preliminares ou atendimento a solicitações do usuário (art. 7º, V): resposta às mensagens enviadas no formulário de contato e funcionamento dos jogos acessados.',
          'Cumprimento de obrigação legal ou regulatória (art. 7º, II): registro de consentimentos, atendimento às solicitações dos titulares (art. 18 da LGPD) e cumprimento de ordens judiciais válidas.',
          'Legítimo interesse (art. 7º, IX): segurança da aplicação, proteção contra abuso/ataques, logs técnicos sanitizados de falhas e contagem agregada não identificável de acessos a jogos.'
        ]
      },
      {
        id: 'cookies-terceiros',
        title: '4. Cookies, Armazenamento Local e Serviços de Terceiros',
        paragraphs: [
          'Utilizamos armazenamento local estritamente necessário para salvar suas preferências de privacidade e o estado básico dos jogos. Tecnologias de medição (Google Analytics — ID G-FPY963T1JC e Firebase Analytics) e de publicidade (Google AdSense — ID ca-pub-6014151375770402) operam com Google Consent Mode v2 configurado por padrão como negado (denied) até que você manifeste seu consentimento.',
          'Detalhes completos sobre cada chave de armazenamento, cookie e fornecedor estão disponíveis na Política de Cookies (/politica-de-cookies) e na Política de Compartilhamento de Dados (/politica-de-compartilhamento-de-dados).'
        ]
      },
      {
        id: 'retencao-armazenamento',
        title: '5. Armazenamento, Transferência Internacional e Retenção',
        paragraphs: [
          'Os dados armazenados pela aplicação são mantidos na infraestrutura em nuvem do Google Firebase / Cloud Firestore, cujos servidores podem estar localizados fora do Brasil (incluindo Estados Unidos), configurando transferência internacional de dados nos termos do art. 33 da LGPD, sujeita às salvaguardas contratuais e de segurança do Google Cloud.',
          'A plataforma não possui rotina automatizada de exclusão programada para mensagens de contato ou registros de solicitações LGPD. Os registros são mantidos pelo tempo necessário ao atendimento da finalidade, comprovação de conformidade legal ou até solicitação válida de eliminação pelo titular, ressalvadas as hipóteses legais de conservação (art. 16 da LGPD).'
        ]
      },
      {
        id: 'criancas-adolescentes',
        title: '6. Privacidade de Crianças e Adolescentes (LGPD — Art. 14)',
        paragraphs: [
          'O portal disponibiliza jogos casuais de navegador que não exigem cadastro pessoal. Não solicitamos intencionalmente dados pessoais identificáveis de crianças menores de 12 anos.',
          'Caso pais ou responsáveis legais identifiquem o envio inadvertido de dados pessoais por uma criança ou adolescente (por exemplo, por meio do formulário de contato), podem solicitar a exclusão imediata pelo Canal de Atendimento ao Titular em /central-juridica ou pelo e-mail de privacidade.'
        ]
      },
      {
        id: 'direitos-titular',
        title: '7. Direitos do Titular e Como Exercê-los (LGPD — Art. 18)',
        paragraphs: [
          'Você pode solicitar, a qualquer momento e de forma gratuita:'
        ],
        bullets: [
          'Confirmação da existência de tratamento e acesso aos dados mantidos sobre você;',
          'Correção de dados incompletos, inexatos ou desatualizados;',
          'Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;',
          'Portabilidade dos dados, quando tecnicamente aplicável;',
          'Eliminação de dados pessoais tratados com base no seu consentimento;',
          'Informação sobre as entidades públicas e privadas com as quais houve compartilhamento;',
          'Revogação do consentimento a qualquer momento pelo botão "Preferências de Privacidade" no rodapé ou na Central Jurídica.'
        ],
        callout: {
          type: 'info',
          text: 'Para exercer qualquer direito ou tirar dúvidas sobre privacidade, utilize o formulário oficial na Central Jurídica (/central-juridica#canal-lgpd), que gera protocolo de acompanhamento, ou envie e-mail para o Suporte Cobra Games Jr. em suportecobragamesjr@gmail.com. As solicitações são analisadas manualmente em prazo razoável de até 15 (quinze) dias.'
        }
      },
      {
        id: 'atualizacoes',
        title: '8. Alterações e Controle de Versões',
        paragraphs: [
          'Esta Política pode ser atualizada para refletir mudanças legais, técnicas ou operacionais. Toda nova publicação recebe número de versão, data de atualização e preserva o histórico imutável das versões anteriores para consulta.'
        ]
      }
    ]
  },
  {
    slug: 'termos-de-uso',
    title: 'Termos de Uso e Termos de Serviço',
    shortTitle: 'Termos de Uso',
    category: 'termos_regras',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Estabelece as condições gerais de acesso, navegação e utilização do portal COBRA GAMES JR, de seus jogos web gratuitos e demais serviços digitais oferecidos.',
    legalBasis: [
      'Marco Civil da Internet — Lei nº 12.965/2014',
      'Código Civil — Lei nº 10.406/2002',
      'Código de Defesa do Consumidor — Lei nº 8.078/1990 (quando aplicável)'
    ],
    appliesTo: 'Todos os visitantes e usuários do portal https://www.cobragamesjr.com.br/',
    routePath: '/termos-de-uso',
    lastChangeNote:
      'Consolidação dos Termos de Uso e Termos de Serviço (v3.0.0) com registro de aceite versionado, adequação ao Marco Civil, CDC quando aplicável e cláusulas reais de serviço.',
    sections: [
      {
        id: 'aceitacao-objeto',
        title: '1. Objeto e Aceitação dos Termos',
        paragraphs: [
          'Estes Termos de Uso e Termos de Serviço ("Termos") regulam o acesso e a utilização do site COBRA GAMES JR (https://www.cobragamesjr.com.br/), incluindo seu catálogo de jogos HTML5/WebGL executados no navegador, páginas informativas, formulário de contato e links oficiais para aplicativos móveis.',
          'Ao navegar, jogar ou registrar sua concordância expressa na plataforma, você declara ter lido e compreendido estes Termos, bem como a Política de Privacidade (/politica-de-privacidade) e demais documentos integrantes da Central Jurídica (/central-juridica).',
          'Você pode registrar formalmente sua aceitação da versão vigente na Central Jurídica ou no modal de Termos, sem qualquer caixa previamente marcada.'
        ]
      },
      {
        id: 'natureza-servico',
        title: '2. Natureza dos Serviços Oferecidos',
        paragraphs: [
          'O portal web COBRA GAMES JR oferece acesso gratuito a jogos executados diretamente no navegador e divulgação de aplicativos publicados em lojas oficiais de terceiros (como Google Play).',
          'Atualmente, o portal web não realiza vendas diretas, assinaturas pagas ou processamento de pagamentos no site. Caso sejam oferecidos itens digitais ou compras dentro de aplicativos móveis distribuídos em lojas externas, tais transações serão regidas também pelos termos da respectiva loja e pelo Código de Defesa do Consumidor (Lei nº 8.078/1990), quando aplicável.'
        ]
      },
      {
        id: 'requisitos-acesso',
        title: '3. Condições de Acesso e Disponibilidade',
        paragraphs: [
          'Para utilizar os jogos web, o usuário necessita de dispositivo compatível, navegador atualizado e conexão à internet de sua própria responsabilidade.',
          'Empregamos esforços razoáveis para manter o portal acessível, porém não garantimos disponibilidade ininterrupta, ausência absoluta de erros ou compatibilidade com todos os aparelhos e navegadores. Jogos específicos podem ser colocados em manutenção temporária, atualizados ou descontinuados mediante aviso na interface.'
        ]
      },
      {
        id: 'obrigacoes-conduta',
        title: '4. Obrigações do Usuário e Condutas Proibidas',
        paragraphs: [
          'Ao utilizar o COBRA GAMES JR, o usuário compromete-se a agir de boa-fé e a respeitar a legislação brasileira, sendo expressamente proibido:'
        ],
        bullets: [
          'Tentar invadir, testar vulnerabilidades sem autorização, sobrecarregar servidores ou contornar controles de segurança do portal e do painel administrativo;',
          'Copiar, redistribuir comercialmente, descompilar ou explorar indevidamente código-fonte, artes, marcas ou conteúdos protegidos por direitos autorais;',
          'Utilizar robôs, scripts automatizados ou ferramentas para fraudar estatísticas, manipular jogos ou enviar mensagens em massa (spam) pelos formulários;',
          'Enviar conteúdo ilícito, ofensivo, fraudulento ou dados pessoais de terceiros sem autorização por meio do formulário de contato ou canal LGPD.'
        ]
      },
      {
        id: 'publicidade-links-externos',
        title: '5. Anúncios e Links para Terceiros',
        paragraphs: [
          'O portal pode exibir anúncios gerenciados por redes de publicidade de terceiros (como Google AdSense) para sustentar a oferta gratuita dos jogos, conforme descrito na Política de Anúncios (/politica-de-anuncios).',
          'O site também contém links para páginas externas (como Google Play e redes sociais). O COBRA GAMES JR não controla nem se responsabiliza pelo conteúdo, disponibilidade ou práticas de privacidade de sites de terceiros.'
        ]
      },
      {
        id: 'propriedade-intelectual',
        title: '6. Propriedade Intelectual',
        paragraphs: [
          'A marca COBRA GAMES JR, layout, textos, gráficos, logotipos e jogos próprios são protegidos pela legislação brasileira de direitos autorais (Lei nº 9.610/1998) e de propriedade industrial (Lei nº 9.279/1996). Consulte regras detalhadas em /direitos-autorais.'
        ]
      },
      {
        id: 'responsabilidades-limitacoes',
        title: '7. Limitação de Responsabilidade',
        paragraphs: [
          'Na extensão permitida pela legislação brasileira — sem restringir direitos irrenunciáveis previstos no Código de Defesa do Consumidor quando aplicável —, o COBRA GAMES JR não se responsabiliza por:'
        ],
        bullets: [
          'Interrupções de internet, falhas de energia ou defeitos no dispositivo ou navegador do usuário;',
          'Perda de pontuações ou progresso salvos exclusivamente no armazenamento local (localStorage) do navegador em caso de limpeza de cache, troca de dispositivo ou navegação anônima;',
          'Danos decorrentes do uso indevido da plataforma em desacordo com estes Termos ou com as Regras de Utilização dos Jogos (/regras-dos-jogos).'
        ]
      },
      {
        id: 'legislacao-foro',
        title: '8. Legislação Aplicável, Alterações e Foro',
        paragraphs: [
          'Estes Termos são regidos pelas leis da República Federativa do Brasil. Podemos atualizar estes Termos periodicamente, registrando a nova versão e mantendo histórico das versões anteriores.',
          `Fica eleito o foro da comarca de ${CORPORATE_IDENTIFICATION_BLOCK.forum} para dirimir eventuais controvérsias, ressalvada a competência do domicílio do consumidor quando aplicável o art. 101, I, do Código de Defesa do Consumidor.`
        ]
      },
      {
        id: 'suporte-contato-oficial',
        title: '9. Suporte e Atendimento Oficial',
        paragraphs: [
          'O canal oficial de atendimento aos usuários e visitantes da plataforma é o Suporte Cobra Games Jr., acessível pelo e-mail oficial suportecobragamesjr@gmail.com.',
          'Por meio deste canal recebemos solicitações relacionadas a:'
        ],
        bullets: [
          'Problemas de acesso ao site;',
          'Erros durante a execução dos jogos;',
          'Problemas com downloads;',
          'Sugestões de novos jogos;',
          'Denúncias de conteúdo inadequado;',
          'Problemas técnicos;',
          'Dúvidas gerais sobre a plataforma.'
        ],
        callout: {
          type: 'info',
          text: 'Contato oficial — Suporte Cobra Games Jr.: suportecobragamesjr@gmail.com (também acessível pelas páginas Contato e Ajuda).'
        }
      }
    ]
  },
  {
    slug: 'politica-de-cookies',
    title: 'Política de Cookies e Tecnologias Semelhantes',
    shortTitle: 'Cookies',
    category: 'privacidade_lgpd',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Detalha todos os cookies, chaves de localStorage e sessionStorage utilizados no COBRA GAMES JR, sua finalidade real e como gerenciar ou revogar seu consentimento.',
    legalBasis: ['LGPD — Lei nº 13.709/2018 (Arts. 7º, I e 8º)', 'Marco Civil da Internet — Lei nº 12.965/2014'],
    appliesTo: 'Portal Web COBRA GAMES JR (https://www.cobragamesjr.com.br/)',
    routePath: '/politica-de-cookies',
    lastChangeNote:
      'Atualização v3.0.0: inclusão de inventário real de chaves localStorage/sessionStorage, Google Consent Mode v2 (bloqueio padrão até consentimento) e correção de textos desatualizados.',
    sections: [
      {
        id: 'o-que-sao-cookies',
        title: '1. O Que São Cookies e Tecnologias Semelhantes',
        paragraphs: [
          'Cookies são pequenos arquivos armazenados pelo navegador durante a visita a um site. Além de cookies tradicionais, o portal COBRA GAMES JR utiliza recursos nativos do navegador chamados localStorage e sessionStorage para guardar preferências de privacidade, configurações de tela e pontuações locais dos jogos.'
        ]
      },
      {
        id: 'principio-consentimento',
        title: '2. Regra de Consentimento Prévio (Sem Caixas Pré-Marcadas)',
        paragraphs: [
          'Em conformidade com a LGPD, categorias não essenciais (Medição/Analytics e Publicidade/Marketing) iniciam desmarcadas por padrão e com Google Consent Mode v2 definido como negado (denied).',
          'Essas tecnologias somente são ativadas caso você clique em "Aceitar Todos" ou ative individualmente a categoria desejada em "Preferências de Privacidade". Você pode alterar ou revogar sua escolha a qualquer instante.'
        ]
      },
      {
        id: 'inventario-tecnico',
        title: '3. Inventário Real de Cookies e Armazenamento Local',
        paragraphs: [
          'A tabela abaixo reflete exatamente as chaves e serviços configurados no código do COBRA GAMES JR:'
        ],
        table: {
          headers: ['Chave / Cookie', 'Categoria', 'Origem / Tipo', 'Finalidade real'],
          rows: [
            [
              'cobra_games_cookie_consent_v2',
              'Estritamente necessário',
              'COBRA GAMES JR (localStorage)',
              'Salva suas preferências de cookies, versão aceita dos documentos legais e data da escolha.'
            ],
            [
              'cg_display_mode_<jogo>, kled_3d_best, cache de catálogo',
              'Estritamente necessário / Funcional',
              'COBRA GAMES JR (localStorage)',
              'Guarda modo de exibição escolhido no player, recordes locais do jogo e cache de carregamento.'
            ],
            [
              'Sessão Firebase Auth / 2FA',
              'Estritamente necessário (Admin)',
              'Firebase Auth (localStorage / sessionStorage)',
              'Utilizado exclusivamente na rota /admin para manter sessão segura de administradores autorizados.'
            ],
            [
              'cg_visitor_id, cg_session_id, cg_first_visit_ts, cg_dr_play_count',
              'Medição e Desempenho (Opcional)',
              'COBRA GAMES JR (localStorage / sessionStorage)',
              'Identificadores aleatórios usados apenas se você consentir com Analytics, para medir visitas, tempo de jogo e eventos técnicos no Firestore.'
            ],
            [
              '_ga, _ga_* (ID G-FPY963T1JC)',
              'Medição e Desempenho (Opcional)',
              'Google Analytics 4 / Firebase Analytics',
              'Estatísticas agregadas de audiência e desempenho do portal (bloqueado até consentimento via Consent Mode v2).'
            ],
            [
              'IDE, DSID, __gads, __gpi (ca-pub-6014151375770402)',
              'Publicidade e Marketing (Opcional)',
              'Google AdSense (Google LLC)',
              'Exibição e personalização de anúncios (ad_storage, ad_user_data e ad_personalization permanecem negados sem consentimento).'
            ]
          ]
        }
      },
      {
        id: 'como-gerenciar',
        title: '4. Como Alterar Preferências ou Limpar Dados Locais',
        paragraphs: [
          'Você dispõe de três formas simples para controlar cookies e dados locais:'
        ],
        bullets: [
          'Painel "Preferências de Privacidade": disponível no rodapé de todas as páginas e na Central Jurídica (/central-juridica), permitindo ativar ou desativar Analytics e Publicidade a qualquer momento;',
          'Botão "Limpar dados locais deste navegador": disponível na Central Jurídica para remover identificadores locais (cg_visitor_id, cg_session_id e métricas locais) diretamente do seu dispositivo;',
          'Configurações do navegador e do Google: você pode bloquear ou apagar cookies nas configurações do Chrome, Firefox, Edge ou Safari, gerenciar preferências de anúncios e desativar a publicidade personalizada diretamente nas Configurações de Anúncios do Google em https://adssettings.google.com ou pelo portal www.aboutads.info.'
        ]
      }
    ]
  },
  {
    slug: 'politica-de-protecao-de-dados',
    title: 'Política de Proteção de Dados e Governança LGPD',
    shortTitle: 'Proteção de Dados',
    category: 'privacidade_lgpd',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Define os princípios de governança, minimização, responsabilidades internas, gestão de incidentes e relacionamento com titulares e com a ANPD.',
    legalBasis: ['LGPD — Lei nº 13.709/2018 (Arts. 6º, 41, 46, 48 e 50)'],
    appliesTo: 'Operações e administração da plataforma COBRA GAMES JR',
    routePath: '/politica-de-protecao-de-dados',
    lastChangeNote: 'Criação do documento dedicado de Governança e Proteção de Dados (v3.0.0).',
    sections: [
      {
        id: 'principios-lgpd',
        title: '1. Princípios Aplicados ao Tratamento de Dados',
        paragraphs: [
          'O COBRA GAMES JR adota como diretriz o tratamento mínimo de dados pessoais (minimização), estruturando o portal web para que o público possa jogar gratuitamente sem necessidade de criar conta ou informar documentos pessoais.',
          'Todo tratamento observa os princípios do art. 6º da LGPD: finalidade, adequação, necessidade, livre acesso, qualidade dos dados, transparência, segurança, prevenção, não discriminação e responsabilização.'
        ]
      },
      {
        id: 'encarregado-dpo',
        title: '2. Encarregado pelo Tratamento de Dados (DPO)',
        paragraphs: [
          'Nos termos do art. 41 da LGPD, o Encarregado de Dados atua como canal de comunicação entre o controlador, os titulares dos dados e a Autoridade Nacional de Proteção de Dados (ANPD).'
        ],
        bullets: [
          `Nome do Encarregado (DPO): ${CORPORATE_IDENTIFICATION_BLOCK.dpoName}`,
          `E-mail dedicado do Encarregado: ${CORPORATE_IDENTIFICATION_BLOCK.dpoEmail}`,
          `Canal operacional atual: ${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail}`,
          'Canal online com geração de protocolo: https://www.cobragamesjr.com.br/central-juridica#canal-lgpd'
        ]
      },
      {
        id: 'ciclo-de-vida-e-governanca',
        title: '3. Ciclo de Vida dos Dados e Auditoria Interna',
        paragraphs: [
          'Os documentos jurídicos, registros de consentimento e solicitações de titulares são centralizados no painel administrativo com controle de acesso restrito e histórico imutável de versões publicadas.',
          'Nenhuma edição administrativa de política legal apaga versões anteriores, garantindo rastreabilidade sobre qual texto estava vigente na data de cada consentimento.'
        ]
      },
      {
        id: 'incidentes-seguranca',
        title: '4. Resposta a Incidentes de Segurança com Dados Pessoais',
        paragraphs: [
          'Caso seja identificado incidente de segurança que possa acarretar risco ou dano relevante aos titulares de dados pessoais, a administração compromete-se a apurar o ocorrido, adotar medidas técnicas de contenção disponíveis e realizar as comunicações cabíveis à ANPD e aos titulares afetados, nos termos do art. 48 da LGPD e das normas vigentes da ANPD.'
        ]
      }
    ]
  },
  {
    slug: 'politica-de-seguranca',
    title: 'Política de Segurança da Informação',
    shortTitle: 'Segurança',
    category: 'seguranca_pi',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Descreve de forma realista e verificável os controles técnicos de segurança implementados na plataforma, bem como as responsabilidades do usuário.',
    legalBasis: ['LGPD — Lei nº 13.709/2018 (Art. 46)', 'Marco Civil da Internet — Lei nº 12.965/2014'],
    appliesTo: 'Infraestrutura web, banco de dados Firestore e painel administrativo do COBRA GAMES JR',
    routePath: '/politica-de-seguranca',
    lastChangeNote:
      'Criação da Política de Segurança (v3.0.0) documentando estritamente os controles verificados em auditoria técnica.',
    sections: [
      {
        id: 'controles-implementados',
        title: '1. Controles Técnicos Efetivamente Implementados',
        paragraphs: [
          'A fim de evitar declarações genéricas ou imprecisas, listamos abaixo exclusivamente as medidas de segurança verificadas na arquitetura atual do COBRA GAMES JR:'
        ],
        bullets: [
          'Comunicação em trânsito via HTTPS/TLS fornecida pela infraestrutura de hospedagem e pelos serviços Google Firebase;',
          'Regras de segurança no Cloud Firestore (firestore.rules) com negação padrão (default deny), validação de esquema e restrição de leitura de mensagens de contato, logs, visitantes, sessões, consentimentos e pedidos LGPD apenas a administradores autenticados e verificados;',
          'Autenticação administrativa restrita via Google Sign-In (Firebase Authentication) com verificação obrigatória de e-mail verificado, lista fechada de administradores autorizados e suporte a autenticação em dois fatores (TOTP 2FA);',
          'Expiração de sessão administrativa (timeout por inatividade de 30 minutos e duração máxima de 8 horas), além de bloqueio temporário após tentativas falhas de código 2FA;',
          'Sanitização de logs do sistema (mascaramento de e-mails e remoção de chaves sensíveis antes da gravação em system_logs) e validação de caminhos no servidor para prevenir path traversal;',
          'Imutabilidade aplicada por regra de banco de dados ao histórico de versões legais (legal_document_versions) e aos registros de consentimento (legal_consents).'
        ]
      },
      {
        id: 'limites-transparencia',
        title: '2. Transparência sobre Limitações Técnicas',
        paragraphs: [
          'Para total transparência, esclarecemos o que a plataforma NÃO executa atualmente:'
        ],
        bullets: [
          'A camada da aplicação não implementa criptografia ponta a ponta customizada para mensagens enviadas pelo formulário de contato ou canal LGPD (os dados trafegam via HTTPS e ficam protegidos em repouso na infraestrutura gerenciada do Google Cloud Firestore);',
          'Não há exclusão automática agendada (cron/TTL automático) para mensagens de contato ou solicitações LGPD — a eliminação ocorre mediante análise e execução administrativa;',
          'Nenhum sistema conectado à internet é absolutamente imune a ataques externos ou vulnerabilidades de terceiros.'
        ]
      },
      {
        id: 'boas-praticas-usuario',
        title: '3. Recomendações de Segurança aos Visitantes e Reporte de Vulnerabilidades',
        paragraphs: [
          'Recomendamos que o usuário mantenha seu navegador e sistema operacional atualizados e não insira senhas, dados bancários ou documentos sensíveis nos formulários de contato do portal (que jamais solicitam esse tipo de dado).',
          `Se você identificar qualquer falha de segurança ou comportamento suspeito na plataforma, comunique imediatamente pelo e-mail ${CORPORATE_IDENTIFICATION_BLOCK.portalContactEmail} informando o assunto "Segurança — COBRA GAMES JR".`
        ]
      }
    ]
  },
  {
    slug: 'politica-de-compartilhamento-de-dados',
    title: 'Política de Compartilhamento de Dados e Terceiros',
    shortTitle: 'Compartilhamento',
    category: 'privacidade_lgpd',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Informa de maneira objetiva com quais fornecedores de tecnologia e terceiros os dados podem ser compartilhados e sob quais condições.',
    legalBasis: ['LGPD — Lei nº 13.709/2018 (Arts. 9º, V e 18, VII)'],
    appliesTo: 'Portal Web COBRA GAMES JR e integrações ativas',
    routePath: '/politica-de-compartilhamento-de-dados',
    lastChangeNote: 'Criação da Política de Compartilhamento de Dados (v3.0.0) listando todos os provedores reais identificados.',
    sections: [
      {
        id: 'nao-venda',
        title: '1. Compromisso de Não Comercialização de Dados Pessoais',
        paragraphs: [
          'O COBRA GAMES JR não vende, aluga nem comercializa listas de dados pessoais de seus visitantes para terceiros. O compartilhamento ocorre apenas com provedores essenciais de infraestrutura, mediante consentimento quando aplicável, ou para cumprimento de obrigação legal.'
        ]
      },
      {
        id: 'parceiros-ativos',
        title: '2. Fornecedores e Serviços de Terceiros Utilizados',
        paragraphs: [
          'Os seguintes serviços externos interagem com o funcionamento da plataforma:'
        ],
        table: {
          headers: ['Fornecedor / Serviço', 'Papel / Finalidade', 'Condição de ativação'],
          rows: [
            [
              'Google Firebase / Cloud Firestore (Google LLC)',
              'Banco de dados, hospedagem de catálogo de jogos/banners, mensagens de contato, solicitações LGPD, gestão jurídica e autenticação administrativa.',
              'Essencial para operação da plataforma; telemetria de eventos/visitantes somente com consentimento de Analytics.'
            ],
            [
              'Google Analytics 4 (G-FPY963T1JC) e Firebase Analytics',
              'Análise agregada de tráfego, páginas visitadas e uso dos jogos.',
              'Somente com consentimento expresso do visitante para Medição/Analytics (Google Consent Mode v2).'
            ],
            [
              'Google AdSense (ca-pub-6014151375770402)',
              'Exibição de anúncios publicitários no portal.',
              'Armazenamento e personalização publicitária condicionados ao consentimento expresso para Publicidade/Marketing.'
            ],
            [
              'Google AdMob / Google Play Services (Apps Móveis)',
              'Distribuição de aplicativos Android, anúncios em apps e login opcional no jogo Sub Surf.',
              'Aplicável somente quando o usuário instala e utiliza aplicativos móveis na Google Play.'
            ],
            [
              'Provedor de Hospedagem / CDN (Vercel / Infraestrutura Web)',
              'Entrega das páginas HTML, arquivos estáticos e proteção de borda da aplicação.',
              'Essencial para entrega do site ao navegador.'
            ]
          ]
        }
      },
      {
        id: 'autoridades-publicas',
        title: '3. Requisições Legais e Autoridades Públicas',
        paragraphs: [
          'Poderemos compartilhar informações estritamente necessárias com autoridades judiciais, policiais ou administrativas competentes (incluindo a ANPD) quando houver obrigação legal ou ordem judicial específica, nos termos do Marco Civil da Internet e da LGPD.'
        ]
      }
    ]
  },
  {
    slug: 'politica-de-exclusao-de-dados',
    title: 'Política de Exclusão de Conta e Dados',
    shortTitle: 'Exclusão de Dados',
    category: 'privacidade_lgpd',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Explica como excluir dados armazenados localmente no navegador, solicitar exclusão de dados registrados no portal web e excluir contas vinculadas ao app Sub Surf.',
    legalBasis: ['LGPD — Lei nº 13.709/2018 (Art. 18, IV e VI)', 'Política de Segurança de Dados do Google Play'],
    appliesTo: 'Portal Web COBRA GAMES JR e aplicativo móvel Sub Surf',
    routePath: '/politica-de-exclusao-de-dados',
    lastChangeNote:
      'Criação da Política geral de Exclusão de Conta e Dados (v3.0.0) integrando o portal web e o fluxo do aplicativo Sub Surf.',
    sections: [
      {
        id: 'exclusao-portal-web',
        title: '1. Exclusão de Dados no Portal Web COBRA GAMES JR',
        paragraphs: [
          'Como o portal web não possui contas públicas de jogadores, os dados associados à sua visita dividem-se em duas camadas:'
        ],
        bullets: [
          'Dados locais no navegador (exclusão imediata por você): na Central Jurídica (/central-juridica), clique em "Limpar dados locais deste navegador" para apagar imediatamente identificadores locais (cg_visitor_id, cg_session_id, contadores e preferências locais de jogos), ou limpe os dados do site nas configurações do navegador;',
          'Dados enviados ao servidor (mensagens de contato, registros de telemetria vinculados a um visitorId informado ou solicitações anteriores): solicite a exclusão pelo formulário oficial em /central-juridica#canal-lgpd ou pelo e-mail suportecobragamesjr@gmail.com.'
        ]
      },
      {
        id: 'exclusao-app-sub-surf',
        title: '2. Exclusão de Conta e Dados do Aplicativo Sub Surf (Android)',
        paragraphs: [
          'Para usuários do aplicativo móvel Sub Surf (com.cobragamesjr.subsurf) que vincularam uma conta Google, disponibilizamos página dedicada com orientações e protocolo de exclusão em /subsurf/excluir-conta (também acessível em /delete-account).',
          'Você pode registrar a solicitação diretamente pelo formulário integrado naquela página ou enviar e-mail para suportecobragamesjr@gmail.com informando o e-mail vinculado à conta.'
        ]
      },
      {
        id: 'prazo-verificacao',
        title: '3. Verificação de Identidade, Prazo e Hipóteses de Retenção Legal',
        paragraphs: [
          'Para proteger você contra pedidos indevidos de terceiros, poderemos solicitar confirmação de titularidade do e-mail antes de concluir a exclusão.',
          'A exclusão não é automática no servidor: cada solicitação é revisada e processada manualmente pela equipe responsável no prazo de até 15 (quinze) dias corridos, com envio de confirmação.',
          'Nos termos do art. 16 da LGPD, determinados registros poderão ser conservados mesmo após o pedido de eliminação exclusivamente quando necessários para cumprimento de obrigação legal ou regulatória, exercício regular de direitos ou comprovação de atendimento à própria solicitação de exclusão.'
        ]
      }
    ]
  },
  {
    slug: 'direitos-autorais',
    title: 'Política de Direitos Autorais e Propriedade Intelectual',
    shortTitle: 'Direitos Autorais',
    category: 'seguranca_pi',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Regula a proteção de marcas, jogos, códigos, artes e define o canal oficial para notificações de suposta violação de direitos autorais.',
    legalBasis: [
      'Lei de Direitos Autorais — Lei nº 9.610/1998',
      'Lei da Propriedade Industrial — Lei nº 9.279/1996',
      'Lei do Software — Lei nº 9.609/1998'
    ],
    appliesTo: 'Todo o conteúdo, código, marcas e ativos exibidos no COBRA GAMES JR',
    routePath: '/direitos-autorais',
    lastChangeNote: 'Criação da Política de Direitos Autorais e Propriedade Intelectual (v3.0.0).',
    sections: [
      {
        id: 'titularidade',
        title: '1. Titularidade e Licença de Uso Limitada',
        paragraphs: [
          'O nome e a identidade visual COBRA GAMES JR, a estrutura do site, textos originais, gráficos, interfaces e jogos desenvolvidos pelo projeto são protegidos pelas Leis nº 9.610/1998, nº 9.609/1998 e nº 9.279/1996.',
          'Concedemos ao visitante uma licença gratuita, pessoal, não exclusiva, intransferível e revogável para acessar e jogar os títulos diretamente na plataforma para entretenimento pessoal e não comercial.'
        ]
      },
      {
        id: 'restricoes',
        title: '2. Usos Não Autorizados',
        paragraphs: [
          'Sem autorização prévia e expressa por escrito do titular, é proibido:'
        ],
        bullets: [
          'Reproduzir, espelhar (scraping/mirroring) ou incorporar (hotlink/iframe não autorizado) jogos ou páginas do portal em sites de terceiros para fins comerciais;',
          'Extrair, modificar, redistribuir ou vender códigos-fonte, modelos 3D, sprites, áudios ou textos da plataforma;',
          'Utilizar a marca ou o logotipo COBRA GAMES JR de forma que sugira endosso, parceria ou representação oficial inexistente.'
        ]
      },
      {
        id: 'componentes-terceiros',
        title: '3. Bibliotecas Open Source e Marcas de Terceiros',
        paragraphs: [
          'A plataforma utiliza bibliotecas de código aberto licenciadas pelos seus respectivos autores (como React, Three.js, Vite, Tailwind CSS e ícones Lucide), respeitando suas licenças originais. Eventuais marcas de terceiros citadas (como Google Play, Android, Google Analytics e AdSense) pertencem aos seus respectivos titulares.'
        ]
      },
      {
        id: 'notificacao-infracao',
        title: '4. Canal para Notificação de Violação de Direitos Autorais',
        paragraphs: [
          'Caso você acredite que algum conteúdo exibido no COBRA GAMES JR viola seus direitos autorais ou de propriedade industrial, encaminhe notificação pelo Canal Jurídico (/central-juridica#canal-lgpd, opção "Direitos Autorais") ou para o e-mail suportecobragamesjr@gmail.com contendo:'
        ],
        bullets: [
          'Identificação completa do titular do direito ou de seu representante legal;',
          'Descrição clara da obra protegida e comprovação razoável de titularidade;',
          'URL exata no portal onde o conteúdo se encontra;',
          'Declaração de boa-fé quanto à veracidade das informações fornecidas.'
        ]
      }
    ]
  },
  {
    slug: 'regras-dos-jogos',
    title: 'Regras de Utilização dos Jogos',
    shortTitle: 'Regras dos Jogos',
    category: 'termos_regras',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Estabelece as normas de fair play, uso adequado dos jogos web, classificação etária orientativa e limitações técnicas sobre recordes locais.',
    legalBasis: ['Termos de Uso COBRA GAMES JR', 'Marco Civil da Internet — Lei nº 12.965/2014'],
    appliesTo: 'Todos os jogos disponíveis no catálogo web do COBRA GAMES JR',
    routePath: '/regras-dos-jogos',
    lastChangeNote: 'Criação das Regras de Utilização dos Jogos (v3.0.0).',
    sections: [
      {
        id: 'uso-justo',
        title: '1. Conduta e Fair Play',
        paragraphs: [
          'Os jogos do COBRA GAMES JR destinam-se exclusivamente ao entretenimento saudável. Não é permitido explorar falhas técnicas (exploits), injetar scripts no console do navegador para alterar estatísticas públicas ou interferir no funcionamento normal do player de jogos.'
        ]
      },
      {
        id: 'progresso-local',
        title: '2. Progresso Local e Pontuações Virtuais',
        paragraphs: [
          'Recordes, pontuações e preferências de tela dos jogos web são salvos localmente no navegador do seu dispositivo (localStorage). Não existe sincronização em nuvem para jogadores do portal web.',
          'Caso você limpe os dados do navegador, utilize aba anônima ou troque de aparelho, o progresso local poderá ser perdido permanentemente, sem possibilidade de recuperação pela equipe.',
          'Eventuais pontos, moedas virtuais, voltas ou recordes exibidos nos jogos possuem caráter meramente recreativo, não representando valor monetário nem podendo ser convertidos em dinheiro.'
        ]
      },
      {
        id: 'saude-recomendacao',
        title: '3. Recomendações de Uso Responsável e Orientação Etária',
        paragraphs: [
          'Recomendamos pausas regulares durante sessões prolongadas de jogo e uso em ambiente bem iluminado. Pessoas com histórico de fotossensibilidade devem ter cautela com efeitos visuais rápidos em jogos de ação ou corrida 3D.',
          'Pais e responsáveis devem acompanhar a navegação de crianças na internet, especialmente quanto ao acesso a anúncios ou links externos.'
        ]
      },
      {
        id: 'manutencao-jogos',
        title: '4. Atualizações e Manutenção de Jogos',
        paragraphs: [
          'Jogos podem receber correções, melhorias de desempenho ou entrar temporariamente em modo de manutenção para ajustes técnicos, situação exibida diretamente na tela do jogo.'
        ]
      }
    ]
  },
  {
    slug: 'regras-de-contas',
    title: 'Regras de Cadastro, Acesso e Utilização de Contas e Serviços',
    shortTitle: 'Contas e Acesso',
    category: 'termos_regras',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Esclarece de forma transparente o modelo real de acesso da plataforma: navegação aberta sem cadastro para visitantes web, acesso restrito ao painel administrativo e login opcional em aplicativos móveis.',
    legalBasis: ['LGPD — Lei nº 13.709/2018', 'Marco Civil da Internet — Lei nº 12.965/2014'],
    appliesTo: 'Visitantes do portal web, administradores autorizados e usuários de apps móveis',
    routePath: '/regras-de-contas',
    lastChangeNote:
      'Criação das Regras de Cadastro, Acesso e Utilização de Contas e Serviços (v3.0.0) refletindo a arquitetura real de autenticação.',
    sections: [
      {
        id: 'acesso-visitantes-web',
        title: '1. Acesso de Visitantes no Portal Web (Sem Cadastro Público)',
        paragraphs: [
          'O portal web https://www.cobragamesjr.com.br/ não possui sistema de criação de conta ou login público para visitantes. Qualquer pessoa pode navegar pelo catálogo, ler as políticas e jogar gratuitamente sem fornecer senha ou cadastro.',
          'Sempre que você utilizar serviços interativos do portal (como o formulário de contato ou o canal LGPD), deverá informar dados verdadeiros e pertencentes a você.'
        ]
      },
      {
        id: 'contas-administrativas',
        title: '2. Contas Administrativas (Acesso Restrito)',
        paragraphs: [
          'O sistema de autenticação via Google (Firebase Authentication) presente na rota /admin destina-se exclusivamente aos administradores formalmente autorizados na lista de controle do projeto.',
          'Tentativas não autorizadas de acesso ao painel administrativo são bloqueadas automaticamente pelas regras de autenticação e segurança do banco de dados, podendo ser registradas em logs de auditoria.'
        ]
      },
      {
        id: 'contas-apps-moveis',
        title: '3. Contas em Aplicativos Móveis (Ex.: Sub Surf)',
        paragraphs: [
          'Em aplicativos móveis distribuídos separadamente na Google Play (como Sub Surf), o usuário pode optar por utilizar login com sua conta Google para salvar progresso, conquistas ou recursos específicos do aplicativo.',
          'O uso dessas contas sujeita-se às regras descritas na Política de Privacidade do aplicativo (/subsurf/politica-de-privacidade), sendo garantido o direito de exclusão integral da conta e dos dados em /subsurf/excluir-conta.'
        ]
      },
      {
        id: 'suspensao-acesso',
        title: '4. Suspensão ou Restrição de Acesso por Uso Indevido',
        paragraphs: [
          'Reservamo-nos o direito de restringir acessos abusivos, automatizados ou que violem os Termos de Uso, as Regras de Utilização dos Jogos ou a legislação vigente, visando proteger a estabilidade da plataforma e os demais usuários.'
        ]
      }
    ]
  },
  {
    slug: 'politica-de-anuncios',
    title: 'Política de Anúncios e Publicidade',
    shortTitle: 'Anúncios',
    category: 'termos_regras',
    version: '3.0.0',
    publishedAt: LEGAL_EFFECTIVE_ISO,
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Explica como funciona a exibição de anúncios no portal (Google AdSense) e em aplicativos móveis (Google AdMob), a verificação via app-ads.txt e o controle do usuário.',
    legalBasis: [
      'LGPD — Lei nº 13.709/2018',
      'Código de Defesa do Consumidor — Lei nº 8.078/1990 (Art. 36)',
      'Políticas do Programa Google AdSense / AdMob'
    ],
    appliesTo: 'Portal Web COBRA GAMES JR e aplicativos móveis com publicidade',
    routePath: '/politica-de-anuncios',
    lastChangeNote:
      'Criação da Política de Anúncios e Publicidade (v3.0.0) alinhada ao Google AdSense, Consent Mode v2 e app-ads.txt.',
    sections: [
      {
        id: 'como-funciona-publicidade',
        title: '1. Modelo de Publicidade e Sustentabilidade Gratuita',
        paragraphs: [
          'Para manter o acesso gratuito aos jogos e à infraestrutura do portal, o COBRA GAMES JR integra a rede de publicidade Google AdSense (identificador de editor ca-pub-6014151375770402) e mantém o arquivo público de verificação de vendedores autorizados (/app-ads.txt) para aplicativos móveis integrados ao Google AdMob.'
        ]
      },
      {
        id: 'consentimento-personalizacao',
        title: '2. Anúncios Personalizados vs. Não Personalizados',
        paragraphs: [
          'Como fornecedor terceirizado independente, o Google utiliza cookies para veicular anúncios no portal COBRA GAMES JR. O uso de cookies de publicidade (incluindo cookies da rede AdSense / DoubleClick) permite que o Google e seus parceiros veiculem anúncios para os usuários com base nas visitas feitas a este e/ou a outros sites na Internet.',
          'A ativação de armazenamento publicitário e personalização de anúncios (parâmetros ad_storage, ad_user_data e ad_personalization do Google Consent Mode v2) permanece desativada por padrão até que você conceda consentimento explícito para a categoria "Publicidade e Marketing" nas Preferências de Privacidade.',
          'Mesmo que você recuse cookies de publicidade personalizada, o site poderá exibir espaços publicitários contextuais não personalizados. Você pode desativar o uso de cookies para publicidade personalizada a qualquer momento acessando as Configurações de Anúncios do Google em https://adssettings.google.com ou visitando o portal de autorregulamentação em www.aboutads.info.'
        ]
      },
      {
        id: 'transparencia-terceiros',
        title: '3. Identificação Publicitária e Responsabilidade dos Anunciantes',
        paragraphs: [
          'Os anúncios exibidos pela rede Google são identificados como publicidade e fornecidos por anunciantes independentes. O COBRA GAMES JR não endossa, garante nem se responsabiliza por produtos, serviços, ofertas ou promessas veiculadas em sites externos acessados por meio de banners publicitários.',
          'Caso encontre algum anúncio impróprio ou enganoso, você pode reportá-lo diretamente pelos controles do próprio anúncio ("Opções de anúncio" do Google) e também nos comunicar pelo canal de contato.'
        ]
      }
    ]
  },
  {
    slug: 'politica-privacidade-sub-surf',
    title: 'Política de Privacidade — Aplicativo Sub Surf (Android)',
    shortTitle: 'App Sub Surf',
    category: 'apps_moveis',
    version: '2.0.0',
    publishedAt: '2026-12-16',
    updatedAt: LEGAL_EFFECTIVE_ISO,
    summary:
      'Documento dedicado ao aplicativo móvel Sub Surf (com.cobragamesjr.subsurf) distribuído na Google Play, acompanhado de canal próprio de exclusão de conta.',
    legalBasis: ['LGPD — Lei nº 13.709/2018', 'Política de Dados do Usuário do Google Play'],
    appliesTo: 'Aplicativo Android Sub Surf (com.cobragamesjr.subsurf)',
    routePath: '/subsurf/politica-de-privacidade',
    isExternalRoute: true,
    lastChangeNote:
      'Integração do documento do aplicativo Sub Surf à Central Jurídica (v2.0.0) com controle de versão e protocolo de exclusão.',
    sections: [
      {
        id: 'resumo-sub-surf',
        title: '1. Acesso à Política Completa do Aplicativo Sub Surf',
        paragraphs: [
          'O aplicativo Android Sub Surf possui páginas dedicadas exigidas pela Google Play Console para transparência de dados móveis e exclusão de conta.',
          'Acesse a Política completa em /subsurf/politica-de-privacidade e o canal dedicado de exclusão de conta e dados em /subsurf/excluir-conta.'
        ]
      }
    ]
  },
  {
    slug: 'privacidade-raposa-lunar',
    title: 'Política de Privacidade – Raposa Lunar',
    shortTitle: 'Raposa Lunar',
    category: 'apps_moveis',
    version: '1.0.0',
    publishedAt: '2026-12-25',
    updatedAt: '2026-12-25',
    summary:
      'Política de Privacidade oficial do aplicativo Android Raposa Lunar, da Cobra Games JR, apresentando as práticas de privacidade, segurança e proteção de dados do jogo.',
    legalBasis: ['LGPD — Lei nº 13.709/2018', 'Política de Dados do Usuário do Google Play'],
    appliesTo: 'Aplicativo Android Raposa Lunar — Cobra Games JR',
    routePath: '/privacidade-raposa-lunar',
    isExternalRoute: true,
    lastChangeNote:
      'Publicação oficial da Política de Privacidade do aplicativo Android Raposa Lunar em /privacidade-raposa-lunar.',
    sections: [
      {
        id: 'resumo-raposa-lunar',
        title: '1. Acesso à Política Completa do Aplicativo Raposa Lunar',
        paragraphs: [
          'O aplicativo Android Raposa Lunar possui página pública dedicada de Política de Privacidade acessível em https://www.cobragamesjr.com.br/privacidade-raposa-lunar, sem necessidade de login ou cadastro.'
        ]
      }
    ]
  },
  {
    slug: 'termos-de-servico-raposa-lunar',
    title: 'Termos de Serviço — Raposa Lunar',
    shortTitle: 'Termos – Raposa Lunar',
    category: 'apps_moveis',
    version: '1.0.0',
    publishedAt: '2026-12-25',
    updatedAt: '2026-12-25',
    summary:
      'Termos de Serviço oficiais do aplicativo Android Raposa Lunar, da Cobra Games JR, estabelecendo licença de uso, conduta, compras via Google Play, propriedade intelectual e direitos do jogador.',
    legalBasis: [
      'Código de Defesa do Consumidor — Lei nº 8.078/1990',
      'Marco Civil da Internet — Lei nº 12.965/2014',
      'Políticas do Google Play'
    ],
    appliesTo: 'Aplicativo Android Raposa Lunar — Cobra Games JR',
    routePath: '/termos-de-servico-raposa-lunar',
    isExternalRoute: true,
    lastChangeNote:
      'Publicação oficial dos Termos de Serviço do aplicativo Android Raposa Lunar em /termos-de-servico-raposa-lunar.',
    sections: [
      {
        id: 'resumo-termos-raposa-lunar',
        title: '1. Acesso aos Termos de Serviço do Aplicativo Raposa Lunar',
        paragraphs: [
          'O aplicativo Android Raposa Lunar possui página pública dedicada de Termos de Serviço acessível em https://www.cobragamesjr.com.br/termos-de-servico-raposa-lunar, sem necessidade de login ou cadastro.'
        ]
      }
    ]
  }
];

export const LEGAL_DOC_MAP: Record<string, LegalDocument> = DEFAULT_LEGAL_DOCUMENTS.reduce(
  (acc, doc) => {
    acc[doc.slug] = doc;
    return acc;
  },
  {} as Record<string, LegalDocument>
);

export const LEGAL_SLUG_ALIASES: Record<string, string> = {
  'politica-privacidade': 'politica-de-privacidade',
  'privacidade': 'politica-de-privacidade',
  'termos': 'termos-de-uso',
  'termos-de-servico': 'termos-de-uso',
  'politica-cookies': 'politica-de-cookies',
  'cookies': 'politica-de-cookies',
  'protecao-de-dados': 'politica-de-protecao-de-dados',
  'lgpd': 'politica-de-protecao-de-dados',
  'seguranca': 'politica-de-seguranca',
  'compartilhamento-de-dados': 'politica-de-compartilhamento-de-dados',
  'exclusao-de-dados': 'politica-de-exclusao-de-dados',
  'exclusao-de-conta': 'politica-de-exclusao-de-dados',
  'propriedade-intelectual': 'direitos-autorais',
  'regras-de-utilizacao-dos-jogos': 'regras-dos-jogos',
  'regras-de-cadastro': 'regras-de-contas',
  'anuncios': 'politica-de-anuncios'
};

export function resolveLegalSlug(rawSlug?: string): string {
  if (!rawSlug) return 'politica-de-privacidade';
  const normalized = rawSlug.trim().toLowerCase().replace(/\.html$/, '');
  if (LEGAL_DOC_MAP[normalized]) return normalized;
  if (LEGAL_SLUG_ALIASES[normalized]) return LEGAL_SLUG_ALIASES[normalized];
  return 'politica-de-privacidade';
}

export function formatIsoDatePtBr(isoOrText?: string): string {
  if (!isoOrText) return LEGAL_EFFECTIVE_DATE;
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrText)) {
    const [year, month, day] = isoOrText.split('-').map(Number);
    const months = [
      'janeiro',
      'fevereiro',
      'março',
      'abril',
      'maio',
      'junho',
      'julho',
      'agosto',
      'setembro',
      'outubro',
      'novembro',
      'dezembro'
    ];
    return `${day} de ${months[(month || 1) - 1] || 'dezembro'} de ${year}`;
  }
  return isoOrText;
}
