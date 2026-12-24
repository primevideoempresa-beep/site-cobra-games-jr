import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Gamepad2,
  Headphones,
  HelpCircle,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { CURRENT_LEGAL_BUNDLE_VERSION } from '../data/legalDocuments';
import { SUPPORT_CONFIG, SUPPORT_TOPICS } from '../lib/supportConfig';
import {
  CopyableSupportEmail,
  SupportMailtoButton,
} from '../components/SupportContactPanel';
import { SeoHead } from '../components/SeoHead';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
} from '../lib/seo';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [errors, setErrors] = useState({ email: '', message: '', consent: '' });
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    let valid = true;
    const newErrors = { email: '', message: '', consent: '' };
    const trimmedEmail = formData.email.trim();
    const trimmedMessage = formData.message.trim();
    const trimmedName = formData.name.trim();

    if (!trimmedEmail) {
      newErrors.email = 'E-mail é obrigatório.';
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = 'Por favor, insira um e-mail válido.';
      valid = false;
    }

    if (!trimmedMessage) {
      newErrors.message = 'A mensagem não pode estar vazia.';
      valid = false;
    } else if (trimmedMessage.length > 2000) {
      newErrors.message = 'A mensagem deve ter no máximo 2000 caracteres.';
      valid = false;
    }

    if (!privacyConsent) {
      newErrors.consent =
        'Confirme a ciência da Política de Privacidade para enviar sua mensagem.';
      valid = false;
    }

    setErrors(newErrors);
    setSubmitError('');

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'contact_messages'), {
        name: trimmedName.slice(0, 120) || 'Visitante',
        email: trimmedEmail.slice(0, 160),
        message: trimmedMessage.slice(0, 2000),
        consentAccepted: true,
        acceptedPrivacyVersion: CURRENT_LEGAL_BUNDLE_VERSION,
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setIsSubmitted(true);
      setFormData({ name: '', email: '', message: '' });
      setPrivacyConsent(false);
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
      submitTimerRef.current = setTimeout(() => {
        setIsSubmitted(false);
      }, 5000);
    } catch (err) {
      console.error('Error submitting contact message:', err);
      setSubmitError(
        `Não foi possível enviar pelo formulário agora. Use o botão abaixo ou envie diretamente para ${SUPPORT_CONFIG.email}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const seoTitle = 'Contato e Suporte Oficial | Cobra Games Jr';
  const seoDescription =
    'Fale com o suporte oficial do Cobra Games Jr para tirar dúvidas sobre jogos online grátis, reportar problemas técnicos, sugerir jogos ou enviar denúncias.';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath="/contato"
        keywords={['contato cobra games jr', 'suporte jogos online', 'Cobra Games Jr']}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            buildOrganizationSchema(),
            buildWebSiteSchema(),
            buildWebPageSchema({
              path: '/contato',
              name: seoTitle,
              description: seoDescription,
              type: 'ContactPage',
            }),
            buildBreadcrumbSchema([
              { name: 'Início', path: '/' },
              { name: 'Contato e Suporte', path: '/contato' },
            ]),
          ],
        }}
      />
      {/* Top Navbar matching Cobra Games Jr dark blue identity */}
      <header className="sticky top-0 z-40 bg-blue-900/95 backdrop-blur-md border-b border-blue-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white font-black text-base sm:text-lg tracking-tight hover:text-cyan-300 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>COBRA GAMES JR</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-blue-100">
            <Link to="/" className="hover:text-white transition-colors">
              Início
            </Link>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
          </nav>

          <Link
            to="/ajuda"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition-colors"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Central de Ajuda</span>
          </Link>
        </div>
      </header>

      {/* Hero Band */}
      <section className="bg-gradient-to-b from-blue-900 to-slate-950 border-b border-slate-800/80 py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 mb-3">
            Atendimento Oficial ao Público
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight max-w-3xl">
            Contato — {SUPPORT_CONFIG.name}
          </h1>
          <p className="mt-4 text-sm sm:text-base md:text-lg text-blue-100/90 max-w-2xl leading-relaxed">
            {SUPPORT_CONFIG.purpose} Utilize nosso e-mail oficial para tirar dúvidas, reportar
            problemas técnicos, enviar sugestões de jogos ou denunciar conteúdos inadequados.
          </p>

          <div className="mt-8 bg-slate-900/90 border border-blue-500/30 rounded-2xl p-5 sm:p-7 max-w-3xl shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {SUPPORT_CONFIG.name}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Canal oficial de atendimento aos usuários e visitantes da plataforma
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-400">
                E-mail oficial de suporte:
              </span>
              <CopyableSupportEmail />
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <SupportMailtoButton size="lg" />
              <Link
                to="/ajuda"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-sm transition-colors"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Ver página de Ajuda</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex-1 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left column: Supported Topics & Identification */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1.5">
                  Tipos de Atendimento
                </p>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  Como nosso suporte pode ajudar
                </h2>
                <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                  Nossa equipe recebe e analisa solicitações relacionadas aos seguintes assuntos:
                </p>
              </div>

              <ul className="space-y-3">
                {SUPPORT_TOPICS.map((topic) => (
                  <li
                    key={topic.id}
                    className="flex items-start gap-3 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5"
                  >
                    <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-white">{topic.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {topic.shortDescription}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Informações Institucionais</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-300">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 mb-0.5">
                    Suporte Oficial
                  </span>
                  <p className="font-semibold text-white">{SUPPORT_CONFIG.name}</p>
                  <a
                    href={SUPPORT_CONFIG.mailto}
                    className="text-cyan-300 hover:text-white text-xs font-mono break-all transition-colors"
                  >
                    {SUPPORT_CONFIG.email}
                  </a>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 mb-0.5">
                    Escritório
                  </span>
                  <address className="not-italic text-xs text-slate-300 leading-relaxed">
                    COBRA GAMES JR LLC
                    <br />
                    Aldeia nº 24, Edifício: 17
                    <br />
                    Brasil
                  </address>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Online Message Form */}
          <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1.5">
                Formulário Online
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-white">Envie uma mensagem</h2>
              <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                Prefere escrever por aqui? Preencha os campos abaixo ou clique no botão de e-mail
                para falar diretamente com{' '}
                <a
                  href={SUPPORT_CONFIG.mailto}
                  className="text-cyan-300 hover:underline font-medium break-all"
                >
                  {SUPPORT_CONFIG.email}
                </a>
                .
              </p>
            </div>

            {isSubmitted ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-2xl p-6 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
                <h3 className="font-bold text-lg text-white">Mensagem enviada!</h3>
                <p className="text-sm text-emerald-200/90">
                  Obrigado pelo contato. Nossa equipe do {SUPPORT_CONFIG.name} analisará sua
                  mensagem e retornará em breve.
                </p>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div>
                  <label
                    htmlFor="contact-page-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5"
                  >
                    Seu nome
                  </label>
                  <input
                    id="contact-page-name"
                    type="text"
                    placeholder="Como podemos chamar você?"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-page-email"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5"
                  >
                    Seu e-mail *
                  </label>
                  <input
                    id="contact-page-email"
                    type="email"
                    placeholder="seuemail@exemplo.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full bg-slate-950 border ${
                      errors.email
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-slate-700 focus:border-blue-500 focus:ring-blue-500'
                    } rounded-xl px-4 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 transition-all`}
                  />
                  {errors.email && (
                    <p className="text-red-400 text-xs sm:text-sm mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-page-message"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5"
                  >
                    Sua mensagem *
                  </label>
                  <textarea
                    id="contact-page-message"
                    placeholder="Descreva sua dúvida, erro encontrado, sugestão de jogo ou denúncia..."
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className={`w-full bg-slate-950 border ${
                      errors.message
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-slate-700 focus:border-blue-500 focus:ring-blue-500'
                    } rounded-xl px-4 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 transition-all`}
                  />
                  {errors.message && (
                    <p className="text-red-400 text-xs sm:text-sm mt-1">{errors.message}</p>
                  )}
                </div>

                <div>
                  <label className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500 shrink-0"
                    />
                    <span>
                      Li e concordo com o tratamento dos dados informados neste formulário para
                      resposta ao contato, conforme a{' '}
                      <Link
                        to="/politica-de-privacidade"
                        className="text-cyan-300 underline hover:text-white"
                      >
                        Política de Privacidade (v{CURRENT_LEGAL_BUNDLE_VERSION})
                      </Link>
                      .
                    </span>
                  </label>
                  {errors.consent && <p className="text-red-400 text-xs mt-1">{errors.consent}</p>}
                </div>

                {submitError && (
                  <p className="text-red-300 text-xs sm:text-sm bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl px-5 py-3.5 font-bold transition-all min-h-[48px] active:scale-[0.98] cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{isSubmitting ? 'Enviando...' : 'Enviar Mensagem'}</span>
                </button>
              </form>
            )}

            <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Ou abra diretamente seu aplicativo de e-mail padrão:</span>
              </p>
              <SupportMailtoButton className="w-full" />
            </div>
          </div>
        </div>
      </main>

      {/* Footer with Support section */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4 sm:px-6 text-xs sm:text-sm text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-black">
            <Gamepad2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span>© 2026 COBRA GAMES JR</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={SUPPORT_CONFIG.mailto}
              className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-white font-semibold break-all"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{SUPPORT_CONFIG.email}</span>
            </a>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <Link to="/ajuda" className="hover:text-white transition-colors">
              Ajuda
            </Link>
            <Link to="/politica-de-privacidade" className="hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-white transition-colors">
              Termos de Uso
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
