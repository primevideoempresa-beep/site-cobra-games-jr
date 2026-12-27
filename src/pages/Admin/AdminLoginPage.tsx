import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldAlert,
  ArrowLeft,
  AlertCircle,
  X,
  Loader2,
  KeyRound,
  Smartphone,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { maskEmail } from '../../lib/security';
import { SeoHead } from '../../components/SeoHead';

export const AdminLoginPage = () => {
  const {
    user,
    login,
    loginWithRedirect,
    isAdmin,
    is2FAPending,
    verify2FACode,
    cancel2FAPending,
    loading,
    isSigningIn,
    error,
    lastErrorCode,
    canUseRedirectFallback,
    clearError,
  } = useAuth();

  const [twoFactorCode, setTwoFactorCode] = useState(['', '', '', '', '', '']);
  const [backupCodeInput, setBackupCodeInput] = useState('');
  const [useBackupMode, setUseBackupMode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [showTimeHelp, setShowTimeHelp] = useState(false);
  const [maskDigits, setMaskDigits] = useState(false);
  const [maskBackupCode, setMaskBackupCode] = useState(true);
  const navigate = useNavigate();

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!loading && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [loading, isAdmin, navigate]);

  useEffect(() => {
    if (is2FAPending) {
      setCodeError(null);
      setTwoFactorCode(['', '', '', '', '', '']);
      const focusTimer = setTimeout(() => {
        if (!useBackupMode && inputRefs.current[0]) {
          inputRefs.current[0].focus();
        }
      }, 150);
      return () => clearTimeout(focusTimer);
    }
  }, [is2FAPending, useBackupMode]);

  const handleGoogleLogin = async () => {
    setCodeError(null);
    clearError();
    await login();
  };

  const handleRedirectFallback = async () => {
    setCodeError(null);
    clearError();
    await loginWithRedirect();
  };

  const handleDigitChange = (index: number, value: string) => {
    if (value.length > 1) {
      const cleanDigits = value.replace(/\D/g, '').slice(0, 6);
      if (cleanDigits.length > 0) {
        const newCode = [...twoFactorCode];
        for (let i = 0; i < 6; i++) {
          newCode[i] = cleanDigits[i] || '';
        }
        setTwoFactorCode(newCode);
        setCodeError(null);

        if (cleanDigits.length === 6) {
          submit2FACode(cleanDigits);
          return;
        }

        const nextFocus = Math.min(cleanDigits.length, 5);
        inputRefs.current[nextFocus]?.focus();
      }
      return;
    }

    const digit = value.replace(/\D/g, '');
    const newCode = [...twoFactorCode];
    newCode[index] = digit;
    setTwoFactorCode(newCode);
    setCodeError(null);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (digit && index === 5) {
      const fullCode = newCode.join('');
      if (fullCode.length === 6) {
        submit2FACode(fullCode);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !twoFactorCode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const submit2FACode = async (codeToVerify?: string) => {
    const code = codeToVerify || (useBackupMode ? backupCodeInput.trim() : twoFactorCode.join(''));
    if (!code) {
      setCodeError('Digite o código de verificação.');
      return;
    }

    setIsVerifyingCode(true);
    setCodeError(null);

    try {
      const result = await verify2FACode(code, { isBackupCode: useBackupMode });
      if (result.success) {
        navigate('/admin', { replace: true });
      } else {
        setCodeError(
          result.error ||
            'Falha na autenticação de dois fatores: código incorreto. Tente novamente.'
        );
        if (!useBackupMode) {
          setTwoFactorCode(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }
      }
    } catch {
      setCodeError('Falha na autenticação de dois fatores. Verifique sua conexão e tente novamente.');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleCancel2FA = async () => {
    await cancel2FAPending();
    setTwoFactorCode(['', '', '', '', '', '']);
    setBackupCodeInput('');
    setCodeError(null);
  };

  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    let timer: any;
    if (loading && !isSigningIn && !is2FAPending) {
      timer = setTimeout(() => setShowReset(true), 5000);
    } else {
      setShowReset(false);
    }
    return () => clearTimeout(timer);
  }, [loading, isSigningIn, is2FAPending]);

  if (loading && !isSigningIn && !is2FAPending) {
    return (
      <div className="min-h-screen bg-[#040814] flex items-center justify-center p-6">
        <SeoHead
          title="Acesso Restrito | Cobra Games Jr"
          description="Área administrativa privada."
          robots="noindex, nofollow, noarchive"
        />
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-blue-500/20 rounded-full" />
            <div className="absolute top-0 left-0 w-20 h-20 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <ShieldAlert className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-cyan-400 animate-pulse" />
          </div>
          <div className="text-center">
            <p className="text-white text-xl font-black mb-2 tracking-tight">PROTEÇÃO COBRA JR</p>
            <p className="text-slate-400 font-bold text-sm animate-pulse">
              Sincronizando com Firebase...
            </p>
          </div>
          {showReset && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all border border-slate-700 cursor-pointer"
            >
              <span>A demora é incomum? Clique para recarregar.</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#040814] flex items-center justify-center p-4 sm:p-6">
      <SeoHead
        title="Acesso Restrito | Cobra Games Jr"
        description="Área administrativa privada."
        robots="noindex, nofollow, noarchive"
      />
      <div className="max-w-md w-full">
        {/* Header Icon & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-4 bg-blue-500/15 rounded-3xl mb-4 border border-cyan-500/30 shadow-lg shadow-blue-900/30">
            {is2FAPending ? (
              <Smartphone className="w-11 h-11 text-cyan-400" />
            ) : (
              <Lock className="w-11 h-11 text-cyan-400" />
            )}
          </div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-cyan-400 mb-1">
            Cobra Games JR · Admin Master
          </p>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tight">
            {is2FAPending ? 'VERIFICAÇÃO 2FA' : 'PAINEL RESTRITO'}
          </h1>
          <p className="text-slate-400 text-sm">
            {is2FAPending
              ? 'Etapa de segurança adicional com Google Authenticator'
              : 'Acesso exclusivo aos administradores autorizados.'}
          </p>
        </div>

        {/* Card Box */}
        <div className="bg-[#0b1326] border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl shadow-black/50 relative overflow-hidden">
          {is2FAPending && (
            <div className="mb-6 p-3.5 bg-[#070d1c] border border-slate-800 rounded-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest leading-none">
                    Google Autenticado
                  </p>
                  <p className="text-xs font-mono text-slate-200 truncate mt-1 tracking-wider">
                    {maskEmail(user?.email)}
                  </p>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase shrink-0">
                Etapa 1 OK
              </span>
            </div>
          )}

          {(error || codeError) && (
            <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 relative">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-rose-300 text-sm font-bold leading-tight">
                  {codeError || error}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCodeError(null);
                  clearError();
                }}
                className="text-rose-400/60 hover:text-rose-300 transition-colors cursor-pointer"
                aria-label="Fechar erro"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {is2FAPending ? (
            <div className="space-y-6">
              {!useBackupMode ? (
                <>
                  <div className="text-center">
                    <p className="text-sm text-slate-300 font-medium">
                      <span>Abra o aplicativo </span>
                      <strong className="text-white">Google Authenticator</strong>
                      <span> no seu celular e digite o código de 6 dígitos gerado para </span>
                      <span className="text-cyan-400 font-semibold">Cobra Games Jr</span>
                      <span>:</span>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2 sm:gap-2.5">
                      {twoFactorCode.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type={maskDigits ? 'password' : 'text'}
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={digit}
                          onChange={(e) => handleDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(idx, e)}
                          className={`w-11 sm:w-12 h-14 sm:h-16 text-center text-2xl font-mono font-black rounded-2xl border transition-all bg-[#060b18] focus:outline-none ${
                            digit
                              ? 'border-cyan-400 text-white shadow-lg shadow-cyan-500/15'
                              : 'border-slate-700 text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMaskDigits(!maskDigits)}
                        className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors px-1 cursor-pointer"
                        title={maskDigits ? 'Exibir dígitos' : 'Ocultar dígitos para privacidade'}
                      >
                        <span
                          key={maskDigits ? 'mask-on' : 'mask-off'}
                          className="inline-flex items-center gap-1"
                        >
                          {maskDigits ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                          <span>{maskDigits ? 'Mostrar dígitos' : 'Camuflar dígitos'}</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => submit2FACode()}
                    disabled={isVerifyingCode || twoFactorCode.join('').length !== 6}
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-lg shadow-blue-900/40 cursor-pointer"
                  >
                    {isVerifyingCode ? (
                      <span key="verifying" className="inline-flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Validando Código...</span>
                      </span>
                    ) : (
                      <span key="verify-idle" className="inline-flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Confirmar e Acessar Painel</span>
                      </span>
                    )}
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Digite um dos seus códigos de recuperação de emergência salvos durante a ativação:
                    </p>
                  </div>

                  <div className="relative">
                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input
                      type={maskBackupCode ? 'password' : 'text'}
                      placeholder="Ex: 8392-1940"
                      value={backupCodeInput}
                      onChange={(e) => {
                        setBackupCodeInput(e.target.value.toUpperCase());
                        setCodeError(null);
                      }}
                      className="w-full bg-[#060b18] border border-slate-700 rounded-2xl py-3.5 pl-12 pr-12 text-white font-mono text-center tracking-widest font-bold placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => setMaskBackupCode(!maskBackupCode)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 p-1 cursor-pointer"
                      title={maskBackupCode ? 'Mostrar código' : 'Ocultar código'}
                    >
                      <span
                        key={maskBackupCode ? 'backup-mask-on' : 'backup-mask-off'}
                        className="inline-flex"
                      >
                        {maskBackupCode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => submit2FACode()}
                    disabled={isVerifyingCode || !backupCodeInput.trim()}
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-black py-3.5 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                  >
                    {isVerifyingCode ? (
                      <span key="verifying-backup" className="inline-flex">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </span>
                    ) : (
                      <span key="verify-backup-idle">Validar Código de Backup</span>
                    )}
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setUseBackupMode(!useBackupMode);
                      setCodeError(null);
                    }}
                    className="text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    <span>
                      {useBackupMode
                        ? 'Voltar para código do Authenticator'
                        : 'Não tem o celular? Use código de backup'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTimeHelp(!showTimeHelp)}
                    className="text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                    title="Ajuda com relógio"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Ajuda</span>
                  </button>
                </div>

                {showTimeHelp && (
                  <div className="p-3 bg-[#070d1c] rounded-xl border border-slate-800 text-xs text-slate-400 leading-relaxed">
                    <p className="font-bold text-slate-200 mb-1">Dica de sincronização de horário:</p>
                    O Google Authenticator depende da hora exata do seu telefone. Se os códigos estiverem falhando, vá nas Configurações do seu celular e garanta que{' '}
                    <strong>Data e Hora Automáticas</strong> estejam ativadas.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCancel2FA}
                  className="w-full mt-1 py-2.5 text-slate-400 hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Cancelar e trocar de conta</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSigningIn || loading}
                className="w-full bg-white hover:bg-slate-100 disabled:bg-slate-200 text-slate-950 font-black py-4 rounded-2xl transition-all duration-200 flex items-center justify-center gap-3 mb-4 active:scale-[0.98] disabled:scale-100 disabled:opacity-80 shadow-xl cursor-pointer"
              >
                {isSigningIn ? (
                  <span key="signing-in" className="inline-flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Conectando com o Google...</span>
                  </span>
                ) : (
                  <span key="google-idle" className="inline-flex items-center gap-3">
                    <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                    <span>Entrar com Google</span>
                  </span>
                )}
              </button>

              {canUseRedirectFallback &&
                (lastErrorCode === 'auth/popup-blocked' ||
                  lastErrorCode === 'auth/operation-not-supported-in-this-environment') && (
                  <button
                    type="button"
                    onClick={handleRedirectFallback}
                    disabled={isSigningIn || loading}
                    className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white font-bold py-3 rounded-2xl transition-all flex items-center justify-center gap-2 mb-4 border border-slate-700 text-xs cursor-pointer"
                  >
                    <span>Entrar via redirecionamento Google</span>
                  </button>
                )}

              <div className="space-y-4">
                <div className="p-4 bg-[#070d1c] rounded-2xl border border-slate-800">
                  <p className="text-slate-400 text-[10px] uppercase font-black tracking-widest mb-1">
                    Nível de Acesso
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-white text-sm font-semibold tracking-wide">
                      Acesso Restrito ao Proprietário
                    </p>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                      Protegido
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-blue-500/10 border border-cyan-500/25 rounded-2xl flex items-center gap-2.5 text-xs text-cyan-300">
                  <Smartphone className="w-4 h-4 shrink-0 text-cyan-400" />
                  <span>Proteção por autenticação de dois fatores (Google 2FA) ativa.</span>
                </div>

                <p className="text-slate-500 text-xs text-center leading-relaxed px-2">
                  Ao autenticar, sua identidade é validada via Google com protocolo de alta segurança.
                  <br />
                  Se o 2FA estiver ativado, o código do Authenticator será exigido para liberar o painel.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-8 flex items-center gap-2 text-slate-400 hover:text-cyan-300 transition-colors mx-auto font-bold text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para o site principal</span>
        </button>
      </div>
    </div>
  );
};
