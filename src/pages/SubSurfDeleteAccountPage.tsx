import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Mail, Send } from 'lucide-react';
import { LegalService } from '../services/legalService';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

export const SubSurfDeleteAccountPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmIrreversible, setConfirmIrreversible] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [protocol, setProtocol] = useState<string | null>(null);
  const [submittingOnline, setSubmittingOnline] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const buildMessage = () => {
    const lines = [
      'Olá, equipe Cobra Games Jr,',
      '',
      'Solicito a exclusão permanente da minha conta e dos dados associados ao aplicativo Sub Surf – Cobra Games Jr (com.cobragamesjr.subsurf).',
      '',
      `E-mail da conta Google: ${email.trim()}`,
    ];
    if (playerId.trim()) {
      lines.push(`ID de Jogador: ${playerId.trim()}`);
    }
    if (notes.trim()) {
      lines.push(`Observações: ${notes.trim()}`);
    }
    lines.push('', 'Estou ciente de que a exclusão é definitiva e irreversível.');
    return lines.join('\n');
  };

  const validateEmail = () => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Informe um endereço de e-mail válido da conta Google vinculada.');
      setFeedback('');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail()) return;
    const subject = encodeURIComponent('Exclusão de Conta – Sub Surf – Cobra Games Jr');
    const body = encodeURIComponent(buildMessage());
    window.location.href = `mailto:suportecobragamesjr@gmail.com?subject=${subject}&body=${body}`;
    setFeedback('Seu aplicativo de e-mail foi aberto com a solicitação preenchida para suportecobragamesjr@gmail.com.');
  };

  const handleRegisterOnline = async () => {
    if (!validateEmail()) return;
    if (!confirmIrreversible) {
      setError('Marque a caixa de ciência da irreversibilidade para registrar o protocolo online.');
      return;
    }
    setError('');
    setSubmittingOnline(true);
    try {
      const detailsText = [
        'Solicitação de exclusão permanente de conta e dados do aplicativo Sub Surf (com.cobragamesjr.subsurf).',
        playerId.trim() ? `ID de Jogador: ${playerId.trim()}` : '',
        notes.trim() ? `Observações: ${notes.trim()}` : ''
      ]
        .filter(Boolean)
        .join('\n');

      const res = await LegalService.submitPrivacyRequest({
        type: 'exclusao',
        scope: 'sub_surf_app',
        fullName: fullName.trim() || 'Titular de Conta Sub Surf',
        email: email.trim(),
        details: detailsText
      });
      setProtocol(res.protocol);
      setFeedback(`Solicitação registrada com sucesso sob o protocolo ${res.protocol}. A exclusão será verificada e concluída manualmente em até 15 dias.`);
      setConfirmIrreversible(false);
    } catch {
      setError('Não foi possível registrar online agora. Utilize o botão "Abrir e-mail de solicitação" ou envie diretamente para suportecobragamesjr@gmail.com.');
    } finally {
      setSubmittingOnline(false);
    }
  };

  const handleCopyText = async () => {
    if (!validateEmail()) return;
    const text = `Para: suportecobragamesjr@gmail.com\nAssunto: Exclusão de Conta – Sub Surf – Cobra Games Jr\n\n${buildMessage()}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFeedback('Texto da solicitação copiado! Envie para suportecobragamesjr@gmail.com.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFeedback('Envie seu pedido diretamente para suportecobragamesjr@gmail.com.');
    }
  };

  const seoTitle = 'Exclusão de Conta e Dados – Sub Surf | Cobra Games Jr';
  const seoDescription =
    'Saiba como excluir permanentemente sua conta e dados associados ao aplicativo Android Sub Surf – Cobra Games Jr (com.cobragamesjr.subsurf).';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 font-sans antialiased flex flex-col">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/excluir-conta"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: '/excluir-conta',
              name: seoTitle,
              description: seoDescription,
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Central Jurídica', path: '/central-juridica' },
              { name: 'Exclusão de Conta – Sub Surf', path: '/excluir-conta' },
            ]),
          ],
        }}
      />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-base font-bold tracking-tight text-slate-900 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0"
          >
            COBRA GAMES JR
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-500" aria-label="Navegação da página">
            <a href="#no-app" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">No aplicativo</a>
            <a href="#pela-web" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Pela web</a>
            <a href="#dados-excluidos" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Dados excluídos</a>
            <a href="#retencao" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">Retenção</a>
          </nav>

          <Link
            to="/subsurf/politica-de-privacidade"
            className="px-4 py-2 min-h-[40px] inline-flex items-center justify-center rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Política de Privacidade
          </Link>
        </div>
      </header>

      <section className="bg-white border-b border-slate-200 py-12 sm:py-14 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3.5">
            <span>Cobra Games Jr</span>
            <span aria-hidden="true">·</span>
            <span>Versão v2.0.0</span>
            <span aria-hidden="true">·</span>
            <span>Atualização: 24 de dezembro de 2026</span>
            <span aria-hidden="true">·</span>
            <span>LGPD, GDPR &amp; Google Play</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15] max-w-2xl text-balance mb-4">
            Exclusão de Conta – Sub Surf – Cobra Games Jr
          </h1>

          <p className="text-base text-slate-600 leading-relaxed max-w-3xl mb-7">
            Esta página descreve como solicitar a exclusão permanente da sua conta e dos dados associados ao aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">com.cobragamesjr.subsurf</code>), desenvolvido pela <strong className="font-semibold text-slate-900">Cobra Games Jr</strong>, tanto diretamente dentro do aplicativo quanto pela web caso você já tenha desinstalado o jogo.
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-slate-200 py-4 gap-4">
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Aplicativo</dt>
              <dd className="text-sm font-semibold text-slate-900">
                Sub Surf – Cobra Games Jr
                <div className="mt-1">
                  <code className="font-mono text-xs font-normal bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                    com.cobragamesjr.subsurf
                  </code>
                </div>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Desenvolvedor / Controlador</dt>
              <dd className="text-sm font-semibold text-slate-900">Cobra Games Jr</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">E-mail de Exclusão</dt>
              <dd className="text-sm font-semibold">
                <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 hover:underline break-all">
                  suportecobragamesjr@gmail.com
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500 mb-1">Prazo de Atendimento</dt>
              <dd className="text-sm font-semibold text-slate-900">Imediato no app · até 15 dias por e-mail</dd>
            </div>
          </dl>
        </div>
      </section>

      <main className="max-w-4xl w-full mx-auto px-6 py-12 flex-1">
        <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 lg:p-12 leading-relaxed">
          <section id="no-app" className="space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              1. Excluir conta diretamente no aplicativo (recomendado)
            </h2>
            <p className="max-w-[68ch]">
              Se você ainda possui o aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> instalado no seu dispositivo Android, pode excluir sua conta e seus dados sincronizados em nuvem imediatamente:
            </p>
            <ol className="list-decimal pl-5 space-y-2.5 max-w-[68ch]">
              <li>Abra o aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> no seu aparelho.</li>
              <li>Toque no ícone de <strong className="font-semibold text-slate-900">Configurações</strong> no menu principal.</li>
              <li>Selecione a opção <strong className="font-semibold text-slate-900">Excluir minha conta</strong>.</li>
              <li>Leia o aviso de irreversibilidade e confirme a exclusão permanente.</li>
            </ol>
            <div className="p-4 sm:p-5 bg-blue-50/70 border border-blue-100 rounded-lg text-sm text-slate-900">
              <strong className="font-semibold">Modo Visitante (sem login Google):</strong> caso você nunca tenha conectado uma conta Google, todo o seu progresso é salvo apenas localmente no aparelho (Android DataStore). Para apagar esses dados, limpe os dados do aplicativo nas configurações do Android ou desinstale o jogo.
            </div>
          </section>

          <section id="pela-web" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              2. Solicitar exclusão pela web ou por e-mail
            </h2>
            <p className="max-w-[68ch]">
              Caso já tenha desinstalado o aplicativo ou prefira solicitar a remoção por e-mail, envie uma mensagem para{' '}
              <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 font-medium hover:underline">
                suportecobragamesjr@gmail.com
              </a>{' '}
              com o assunto <strong className="font-semibold text-slate-900">Exclusão de Conta – Sub Surf</strong> informando o e-mail da conta Google vinculada e, se disponível, o seu <strong className="font-semibold text-slate-900">ID de Jogador</strong>.
            </p>

            <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-xl pt-2">
              <div className="space-y-1.5">
                <label htmlFor="delete-account-name" className="block text-sm font-semibold text-slate-900">
                  Nome completo (opcional para e-mail / recomendado para protocolo)
                </label>
                <input
                  id="delete-account-name"
                  type="text"
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-900/15"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="delete-account-email" className="block text-sm font-semibold text-slate-900">
                  E-mail da conta Google vinculada *
                </label>
                <input
                  id="delete-account-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@gmail.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-900/15"
                />
                <p className="text-xs text-slate-500">
                  Usado para localizar sua conta no Firebase Authentication e confirmar a titularidade.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="delete-player-id" className="block text-sm font-semibold text-slate-900">
                  ID de Jogador (opcional)
                </label>
                <input
                  id="delete-player-id"
                  type="text"
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  placeholder="Ex.: UID ou identificador exibido nas Configurações"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-900/15"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="delete-notes" className="block text-sm font-semibold text-slate-900">
                  Observações adicionais (opcional)
                </label>
                <textarea
                  id="delete-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Informe detalhes adicionais, se desejar (ex.: solicitação de pai/responsável legal)."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-900/15"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmIrreversible}
                  onChange={(e) => setConfirmIrreversible(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900 shrink-0"
                />
                <span>
                  Estou ciente de que a exclusão da conta e dos dados em nuvem é definitiva e irreversível após confirmação de titularidade pela equipe.
                </span>
              </label>

              {error && (
                <p role="alert" className="text-sm font-semibold text-red-800">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={submittingOnline}
                  onClick={handleRegisterOnline}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-900 hover:bg-blue-950 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submittingOnline ? 'Registrando...' : 'Registrar protocolo online'}</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Abrir e-mail</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4 text-slate-500" />}
                  <span>{copied ? 'Texto copiado' : 'Copiar texto'}</span>
                </button>
              </div>

              {protocol && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900">
                  <strong>Protocolo gerado:</strong> <code className="font-mono font-bold">{protocol}</code>
                </div>
              )}

              {feedback && (
                <p aria-live="polite" className="text-sm font-semibold text-emerald-800">
                  {feedback}
                </p>
              )}
            </form>
          </section>

          <section id="dados-excluidos" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">3. Quais dados são excluídos</h2>
            <p className="max-w-[68ch]">
              Ao confirmar a exclusão da sua conta do aplicativo <strong className="font-semibold text-slate-900">Sub Surf – Cobra Games Jr</strong> (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">com.cobragamesjr.subsurf</code>), removemos permanentemente os seguintes dados vinculados à sua conta:
            </p>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li><strong className="font-semibold text-slate-900">Dados de autenticação:</strong> identificador único de usuário (UID), nome de exibição e e-mail armazenados no Firebase Authentication.</li>
              <li><strong className="font-semibold text-slate-900">Progresso e perfil em nuvem (Cloud Firestore):</strong> perfil do jogador, apelido, moedas, chaves, recordes, distância percorrida, missões diárias, caça-palavras, pranchas, melhorias, histórico de partidas, registro de recompensas resgatadas e histórico de migração visitante-para-Google.</li>
              <li><strong className="font-semibold text-slate-900">Metadados de sincronização e integridade:</strong> versão de dados (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">dataVersion</code>), identificador do último dispositivo sincronizado (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">lastSyncDeviceId</code>) e hash SHA-256 de integridade (<code className="font-mono text-sm bg-slate-100 text-slate-900 px-1.5 py-0.5 rounded">integrityHash</code>).</li>
              <li><strong className="font-semibold text-slate-900">Preferências de notificações push:</strong> token do Firebase Cloud Messaging (FCM), identificador da instalação e preferências de alertas.</li>
            </ul>
            <div className="p-4 sm:p-5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900">
              <strong className="font-semibold">Atenção:</strong> a exclusão da conta é irreversível. Após concluída, não é possível recuperar recordes, moedas, chaves, pranchas ou itens vinculados à conta excluída.
            </div>
          </section>

          <section id="retencao" className="pt-8 mt-8 border-t border-slate-200 space-y-4 scroll-mt-24">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">4. Dados retidos e prazo de exclusão</h2>
            <ul className="list-disc pl-5 space-y-2.5 max-w-[68ch]">
              <li>
                <strong className="font-semibold text-slate-900">Prazo de exclusão:</strong> solicitações feitas pelo aplicativo são processadas imediatamente; solicitações enviadas por e-mail para{' '}
                <a href="mailto:suportecobragamesjr@gmail.com" className="text-blue-900 font-medium hover:underline">
                  suportecobragamesjr@gmail.com
                </a>{' '}
                são validadas e concluídas em até <strong className="font-semibold text-slate-900">15 dias</strong>.
              </li>
              <li><strong className="font-semibold text-slate-900">Dados mantidos por obrigação legal:</strong> registros estritamente necessários de transações financeiras processadas pela Google Play Store (identificadores de pedido e status de compra no Google Play Billing) podem ser mantidos exclusivamente para cumprimento de obrigações legais, fiscais, contábeis ou prevenção a fraudes, pelo prazo exigido em lei. Não temos acesso a dados bancários ou números de cartão de crédito.</li>
              <li><strong className="font-semibold text-slate-900">Dados locais no aparelho:</strong> fotos de perfil selecionadas via Photo Picker e preferências locais salvas via Android DataStore ficam exclusivamente no seu dispositivo e são apagadas ao limpar o armazenamento do aplicativo ou desinstalá-lo.</li>
            </ul>
            <p className="pt-2 max-w-[68ch]">
              Para mais detalhes sobre como tratamos seus dados pessoais, consulte nossa{' '}
              <Link to="/subsurf/politica-de-privacidade" className="text-blue-900 font-medium hover:underline">
                Política de Privacidade – Sub Surf – Cobra Games Jr
              </Link>.
            </p>
          </section>
        </article>
      </main>

      <footer className="bg-white border-t border-slate-200 py-7 px-6 text-sm text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 Cobra Games Jr. Todos os direitos reservados.</div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-slate-900 transition-colors">Início</Link>
            <Link to="/central-juridica" className="hover:text-slate-900 transition-colors">Central Jurídica</Link>
            <Link to="/subsurf/politica-de-privacidade" className="hover:text-slate-900 transition-colors">
              Política de Privacidade – Sub Surf
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-slate-900 transition-colors">Política Geral</Link>
            <Link to="/termos-de-uso" className="hover:text-slate-900 transition-colors">Termos de Uso</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
