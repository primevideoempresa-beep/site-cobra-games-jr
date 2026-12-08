import React from 'react';
import { Gamepad2, Globe, ShieldCheck, Smartphone, Zap } from 'lucide-react';

const SITE_PILLARS = [
  {
    icon: Globe,
    title: 'Jogue direto no navegador',
    description:
      'Acesse títulos em HTML5 e 3D instantaneamente pelo celular ou computador, sem precisar instalar nada para começar a jogar.',
  },
  {
    icon: Smartphone,
    title: 'Otimizado para dispositivos móveis',
    description:
      'Nossos jogos são projetados para controles rápidos e desempenho fluido em smartphones Android e iOS, com links oficiais para Google Play e App Store.',
  },
  {
    icon: Zap,
    title: 'Partidas rápidas e acessíveis',
    description:
      'De desafios arcade clássicos de cobras famintas a corridas de alta velocidade em 3D, cada título oferece diversão imediata para qualquer hora do dia.',
  },
  {
    icon: ShieldCheck,
    title: 'Ambiente transparente e seguro',
    description:
      'Operamos com políticas claras de privacidade, cookies e termos de uso, além de canal de atendimento direto para dúvidas, suporte e parcerias.',
  },
];

export const SiteDescriptionSection: React.FC = () => {
  return (
    <section
      id="sobre"
      aria-labelledby="sobre-heading"
      className="bg-slate-50 border-t border-slate-200/80 py-14 sm:py-20 md:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Editorial description column */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-blue-600 font-bold tracking-wide uppercase text-xs sm:text-sm mb-2 sm:mb-3">
                Sobre o Site
              </p>
              <h2
                id="sobre-heading"
                className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight"
              >
                Conheça a COBRA GAMES JR
              </h2>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              <p>
                A <strong className="font-semibold text-slate-900">COBRA GAMES JR</strong> é um portal e
                estúdio brasileiro dedicado à criação e publicação de jogos casuais, arcade, ação e
                corrida 3D para dispositivos móveis e navegadores web. Nosso objetivo é levar
                entretenimento leve, dinâmico e gratuito para jogadores de todas as idades, no Brasil
                e no mundo inteiro.
              </p>
              <p>
                Aqui no site oficial você pode explorar nosso catálogo atualizado, filtrar títulos por
                categoria, jogar diversas experiências diretamente pela internet com suporte a tela
                cheia e encontrar os links oficiais para baixar nossos aplicativos na Google Play e na
                App Store.
              </p>
              <p>
                Cada lançamento passa por ajustes contínuos de desempenho, jogabilidade e compatibilidade
                para garantir carregamento rápido tanto em celulares quanto em computadores. Mantemos o
                portal sempre em evolução com novos jogos, melhorias técnicas e atendimento direto para
                nossa comunidade.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="#jogos"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-full shadow-sm transition-colors"
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>Explorar catálogo de jogos</span>
              </a>
              <a
                href="#contatos"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-bold text-sm px-6 py-3 rounded-full transition-colors"
              >
                <span>Falar com a equipe</span>
              </a>
            </div>
          </div>

          {/* Site highlights / pillars column */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {SITE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:border-blue-200 hover:shadow-md transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">{pillar.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
