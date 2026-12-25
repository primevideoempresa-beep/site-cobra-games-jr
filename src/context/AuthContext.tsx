import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  User,
} from 'firebase/auth';
import {
  auth,
  authPersistenceReady,
  firebaseAuthMeta,
  googleProvider,
  requestForToken,
  onMessageListener,
  db,
} from '../lib/firebase';
import { LoggerService } from '../services/logger';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  getTwoFactorConfig,
  verifyTwoFactorToken,
  consumeBackupCode,
} from '../services/twoFactorAuth';
import { SecuritySessionManager } from '../lib/security';

const REDIRECT_PENDING_KEY = 'cg_auth_redirect_pending';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isSigningIn: boolean;
  isAdmin: boolean;
  is2FAEnabled: boolean;
  is2FAPending: boolean;
  is2FAVerified: boolean;
  error: string | null;
  lastErrorCode: string | null;
  canUseRedirectFallback: boolean;
  login: () => Promise<{ success: boolean; requires2FA: boolean }>;
  loginWithRedirect: () => Promise<void>;
  logout: () => Promise<void>;
  verify2FACode: (
    code: string,
    options?: { isBackupCode?: boolean }
  ) => Promise<{ success: boolean; error?: string; usedBackupCode?: boolean }>;
  cancel2FAPending: () => Promise<void>;
  refresh2FAStatus: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getCurrentAuthHostname(): string {
  if (typeof window === 'undefined') return 'desconhecido';
  return window.location.hostname || 'desconhecido';
}

function mapFirebaseError(
  err: any,
  flow: 'popup' | 'redirect' | 'init' | 'auth_listener' | 'admin_check' | '2fa'
): { code: string; message: string } {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const rawCode = typeof err?.code === 'string' && err.code ? err.code : '';
  const code = rawCode || (isOffline ? 'auth/network-request-failed' : 'unknown');
  const currentHost = getCurrentAuthHostname();
  const projectLabel = firebaseAuthMeta.projectId || 'jogos-cobra-jr';

  // Log only the safe error code, hostname, and flow (never tokens, credentials, or raw emails)
  console.error(`[Auth] Erro Firebase (${flow}) em "${currentHost}": ${code}`);
  LoggerService.logAuthEvent(`Falha na autenticação Google (${flow})`, 'warn', {
    errorCode: code,
    flow,
    hostname: currentHost,
  }).catch(() => {});

  switch (code) {
    // 1. Domínio não autorizado
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `Domínio "${currentHost}" não está autorizado no Firebase Authentication (projeto ${projectLabel}) (auth/unauthorized-domain). Adicione este domínio em Firebase Console → Authentication → Settings → Authorized domains.`,
      };

    // 2. Login cancelado / bloqueio de popup
    case 'auth/popup-closed-by-user':
      return {
        code,
        message:
          'Login com Google cancelado: a janela de autenticação foi fechada antes de concluir o acesso (auth/popup-closed-by-user).',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message:
          'Login com Google cancelado por uma nova tentativa simultânea. Clique novamente em "Entrar com Google" (auth/cancelled-popup-request).',
      };
    case 'auth/user-cancelled':
      return {
        code,
        message:
          'Login com Google cancelado antes da autorização da conta (auth/user-cancelled).',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'O popup de login do Google foi bloqueado pelo navegador (auth/popup-blocked). Permita popups para este site ou utilize a opção de redirecionamento abaixo.',
      };

    // 3. Conta Google não autorizada / restrições de conta
    case 'auth/user-disabled':
      return {
        code,
        message:
          'Conta Google não autorizada: esta conta foi desativada no Firebase Authentication (auth/user-disabled).',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message:
          'Conta Google não autorizada: este e-mail já está vinculado a outro método de autenticação (auth/account-exists-with-different-credential).',
      };
    case 'auth/invalid-credential':
    case 'auth/invalid-user-token':
    case 'auth/user-token-expired':
      return {
        code,
        message: `Conta Google não autorizada ou sessão expirada (${code}). Faça login novamente com a conta Google do proprietário.`,
      };

    // 4. Usuário sem permissão administrativa
    case 'permission-denied':
      return {
        code,
        message:
          'Usuário sem permissão administrativa: esta conta Google não está autorizada nas regras de segurança do servidor (permission-denied).',
      };

    // 5. Erro de comunicação / configuração com o Firebase
    case 'auth/operation-not-allowed':
      return {
        code,
        message: `Provedor Google desativado no Firebase Authentication do projeto ${projectLabel} (auth/operation-not-allowed). Habilite "Google" em Authentication → Sign-in method.`,
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        message:
          'Este ambiente não suporta popup de autenticação Google (auth/operation-not-supported-in-this-environment). Abra o painel em uma nova aba ou use o login por redirecionamento.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        message:
          'O navegador bloqueou cookies ou armazenamento local necessários para manter a sessão do Firebase (auth/web-storage-unsupported).',
      };
    case 'auth/network-request-failed':
    case 'unavailable':
    case 'deadline-exceeded':
    case 'aborted':
    case 'auth/timeout':
      return {
        code,
        message: `Erro de comunicação com os servidores do Firebase (${code}). Verifique sua conexão de internet, VPN ou firewall e tente novamente.`,
      };
    case 'auth/internal-error':
      return {
        code,
        message:
          'Erro de comunicação interna com o Firebase Authentication (auth/internal-error). Verifique bloqueadores de cookies de terceiros ou tente novamente em instantes.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message:
          'Muitas solicitações de autenticação enviadas ao Firebase (auth/too-many-requests). Aguarde alguns minutos antes de tentar novamente.',
      };
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      return {
        code,
        message: `Erro de configuração do Firebase: chave de API inválida (${code}). Verifique o projeto configurado (${projectLabel}).`,
      };
    case 'auth/app-not-authorized':
      return {
        code,
        message: `Erro de configuração do Firebase: este aplicativo não está autorizado no projeto ${projectLabel} (auth/app-not-authorized).`,
      };
    case 'resource-exhausted':
      return {
        code,
        message:
          'Erro de comunicação com o Firebase: limite temporário de requisições do Firestore atingido (resource-exhausted). Tente novamente em instantes.',
      };
    default:
      return {
        code,
        message: `Erro de comunicação ou autenticação com o Firebase (${code}). Verifique sua conexão e tente novamente.`,
      };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [is2FAPending, setIs2FAPending] = useState(false);
  const [is2FAVerified, setIs2FAVerified] = useState(false);

  const loginInFlightRef = useRef(false);
  const evaluationIdRef = useRef(0);
  const isMountedRef = useRef(true);

  const canUseRedirectFallback = !isEmbeddedIframe();

  const clearAuthState = useCallback(() => {
    setUser(null);
    setIsAuthorizedAdmin(false);
    setIs2FAEnabled(false);
    setIs2FAVerified(false);
    setIs2FAPending(false);
  }, []);

  const refresh2FAStatus = async () => {
    try {
      const config = await getTwoFactorConfig();
      const enabled = !!config?.enabled;
      if (isMountedRef.current) {
        setIs2FAEnabled(enabled);
      }
    } catch {
      // Falha silenciosa para evitar travamento
    }
  };

  /**
   * Valida identidade, autorização em `authorized_admins` e estado 2FA
   * antes de comitar qualquer estado de autorização no React.
   */
  const evaluateAdminSession = useCallback(
    async (
      targetUser: User | null,
      source: 'init' | 'auth_change' | 'popup' | 'redirect'
    ): Promise<{ authorized: boolean; requires2FA: boolean }> => {
      const evalId = ++evaluationIdRef.current;
      const isStale = () => !isMountedRef.current || evalId !== evaluationIdRef.current;

      if (!targetUser) {
        SecuritySessionManager.clearAdminSession();
        if (!isStale()) {
          clearAuthState();
        }
        return { authorized: false, requires2FA: false };
      }

      // Garante que a autenticação veio do provedor Google (nunca anônimo ou outro provedor não aprovado)
      const hasGoogleProvider = targetUser.providerData?.some(
        (p) => p?.providerId === 'google.com'
      );
      if (targetUser.isAnonymous || (targetUser.providerData?.length > 0 && !hasGoogleProvider)) {
        await LoggerService.logAuthEvent(
          'Bloqueio: provedor de autenticação diferente de Google',
          'critical',
          { source },
          targetUser.email || null
        );
        await signOut(auth).catch(() => {});
        SecuritySessionManager.clearAdminSession();
        if (!isStale()) {
          clearAuthState();
          setLastErrorCode('auth/unauthorized-provider');
          setError('Conta Google não autorizada: utilize exclusivamente uma conta Google válida.');
        }
        return { authorized: false, requires2FA: false };
      }

      const currentEmail = targetUser.email?.trim().toLowerCase();
      if (!currentEmail) {
        await signOut(auth).catch(() => {});
        SecuritySessionManager.clearAdminSession();
        if (!isStale()) {
          clearAuthState();
          setLastErrorCode('auth/missing-email');
          setError('Conta Google não autorizada: nenhum e-mail válido foi retornado pelo provedor.');
        }
        return { authorized: false, requires2FA: false };
      }

      if (targetUser.emailVerified === false) {
        await LoggerService.logAuthEvent(
          'Bloqueio: e-mail não verificado pelo provedor',
          'critical',
          { source },
          currentEmail
        );
        await signOut(auth).catch(() => {});
        SecuritySessionManager.clearAdminSession();
        if (!isStale()) {
          clearAuthState();
          setLastErrorCode('auth/email-not-verified');
          setError('Conta Google não autorizada: o e-mail desta conta Google precisa estar verificado.');
        }
        return { authorized: false, requires2FA: false };
      }

      try {
        // Garante que o token de autenticação esteja sincronizado com o SDK do Firestore
        await targetUser.getIdToken();
        if (isStale()) return { authorized: false, requires2FA: false };

        // Security Pillar: Verify admin identity via Firestore
        const adminRef = doc(db, 'authorized_admins', currentEmail);
        let adminDoc = await getDoc(adminRef);
        if (isStale()) return { authorized: false, requires2FA: false };

        if (!adminDoc.exists()) {
          // Se o documento do proprietário ainda não existe no Firestore (ex.: servidor sem credencial Admin SDK),
          // executa bootstrap protegido exclusivamente pelas regras do servidor para o proprietário verificado.
          // Qualquer outra conta recebe permission-denied diretamente do servidor Firestore.
          try {
            await setDoc(adminRef, {
              role: 'owner',
              verified: true,
              uid: targetUser.uid,
              addedAt: serverTimestamp(),
              lastLoginAt: serverTimestamp(),
            });
            adminDoc = await getDoc(adminRef);
            if (isStale()) return { authorized: false, requires2FA: false };
          } catch {
            // Não-proprietários ou tentativas inválidas são rejeitados pelo servidor e seguem bloqueados abaixo
          }
        }

        if (!adminDoc.exists()) {
          await LoggerService.logAuthEvent(
            'Tentativa de acesso com conta Google sem permissão administrativa',
            'critical',
            {
              authProvider: targetUser.providerData?.[0]?.providerId || 'google',
              source,
            },
            currentEmail
          );

          await signOut(auth).catch(() => {});
          SecuritySessionManager.clearAdminSession();
          if (!isStale()) {
            clearAuthState();
            setLastErrorCode('unauthorized-admin');
            setError(
              'Usuário sem permissão administrativa: esta conta Google foi autenticada, mas não está autorizada a acessar o painel da Cobra Games Jr.'
            );
          }
          return { authorized: false, requires2FA: false };
        }

        const adminData = adminDoc.data() || {};
        const isExplicitlyDisabled = adminData.verified === false;
        const hasValidRole =
          !adminData.role ||
          ['owner', 'admin', 'super_admin'].includes(String(adminData.role).toLowerCase());
        const uidMismatch = Boolean(adminData.uid && adminData.uid !== targetUser.uid);

        if (isExplicitlyDisabled || !hasValidRole || uidMismatch) {
          await LoggerService.logAuthEvent(
            'Bloqueio: divergência nos dados de autorização administrativa',
            'critical',
            {
              source,
              uidMismatch,
              isExplicitlyDisabled,
              invalidRole: !hasValidRole,
            },
            currentEmail
          );

          await signOut(auth).catch(() => {});
          SecuritySessionManager.clearAdminSession();
          if (!isStale()) {
            clearAuthState();
            if (isExplicitlyDisabled) {
              setLastErrorCode('admin-disabled');
              setError(
                'Conta Google não autorizada: esta conta administrativa está desativada na lista de administradores.'
              );
            } else if (uidMismatch) {
              setLastErrorCode('admin-uid-mismatch');
              setError(
                'Conta Google não autorizada: divergência de identidade (UID) detectada para esta conta administrativa.'
              );
            } else {
              setLastErrorCode('admin-invalid-role');
              setError(
                'Usuário sem permissão administrativa: o perfil desta conta não possui permissão válida para o painel.'
              );
            }
          }
          return { authorized: false, requires2FA: false };
        }

        // Vincula o UID do proprietário caso o registro tenha sido criado sem UID
        if (!adminData.uid) {
          try {
            await setDoc(
              adminRef,
              {
                role: adminData.role || 'owner',
                verified: true,
                uid: targetUser.uid,
                lastLoginAt: serverTimestamp(),
              },
              { merge: true }
            );
          } catch {
            // Falha silenciosa se o documento possuir campos legados imutáveis
          }
        }

        // Check 2FA requirement BEFORE setting user/isAuthorizedAdmin so isAdmin never flashes true prematurely
        const config = await getTwoFactorConfig();
        if (isStale()) return { authorized: false, requires2FA: false };

        const enabled = !!config?.enabled;

        if (enabled) {
          const isValidSession = SecuritySessionManager.isSessionValid(targetUser.uid);
          setUser(targetUser);
          setIsAuthorizedAdmin(true);
          setIs2FAEnabled(true);
          setIs2FAVerified(isValidSession);
          setIs2FAPending(!isValidSession);
          setError(null);
          setLastErrorCode(null);
          return { authorized: true, requires2FA: !isValidSession };
        } else {
          // Garante criação da sessão controlada (30m inatividade / 8h máximo) mesmo sem 2FA ativo
          SecuritySessionManager.setAdminSession(targetUser.uid);
          setUser(targetUser);
          setIsAuthorizedAdmin(true);
          setIs2FAEnabled(false);
          setIs2FAVerified(true);
          setIs2FAPending(false);
          setError(null);
          setLastErrorCode(null);
          return { authorized: true, requires2FA: false };
        }
      } catch (err: any) {
        const { code, message } = mapFirebaseError(err, 'admin_check');

        if (code === 'permission-denied') {
          await LoggerService.logAuthEvent(
            'Acesso negado pelas regras do Firestore durante verificação administrativa',
            'critical',
            {
              errorCode: code,
              source,
              authProvider: targetUser.providerData?.[0]?.providerId || 'google',
            },
            currentEmail
          );
          await signOut(auth).catch(() => {});
          SecuritySessionManager.clearAdminSession();
          if (!isStale()) {
            clearAuthState();
            setLastErrorCode(code);
            setError(
              'Usuário sem permissão administrativa: esta conta Google não está autorizada a acessar o painel da Cobra Games Jr (permission-denied).'
            );
          }
          return { authorized: false, requires2FA: false };
        }

        // Transient network / Firebase communication error: do NOT mark as authorized
        if (!isStale()) {
          clearAuthState();
          setLastErrorCode(code);
          setError(message);
        }
        return { authorized: false, requires2FA: false };
      }
    },
    [clearAuthState]
  );

  useEffect(() => {
    isMountedRef.current = true;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const initializeAuth = async () => {
      try {
        // 1. Aguardar configuração da persistência da sessão antes de restaurar estado
        await authPersistenceReady;
        if (cancelled) return;

        // 2. Processar resultado de redirecionamento apenas quando houve redirect pendente ou rota /admin
        let hasPendingRedirect = false;
        try {
          hasPendingRedirect = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
        } catch {
          hasPendingRedirect = false;
        }

        const isOnAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

        let redirectUser: User | null = null;
        if (hasPendingRedirect || isOnAdminRoute) {
          try {
            const redirectResult = await getRedirectResult(auth);
            if (cancelled) return;
            if (redirectResult?.user) {
              redirectUser = redirectResult.user;
              await evaluateAdminSession(redirectResult.user, 'redirect');
            }
          } catch (redirectErr: any) {
            if (cancelled) return;
            // Só exibe erro de redirect na tela se o usuário realmente iniciou login via redirect
            if (hasPendingRedirect) {
              const { code, message } = mapFirebaseError(redirectErr, 'redirect');
              setLastErrorCode(code);
              setError(message);
            }
          } finally {
            try {
              sessionStorage.removeItem(REDIRECT_PENDING_KEY);
            } catch {}
          }
        }

        if (cancelled) return;

        // 3. Aguardar restauração definitiva da sessão persistida antes de liberar rotas protegidas
        await auth.authStateReady();
        if (cancelled) return;

        // 4. Se não veio de getRedirectResult, avaliar usuário restaurado da sessão (ex.: após F5)
        if (!redirectUser) {
          await evaluateAdminSession(auth.currentUser, 'init');
        }

        if (cancelled) return;

        // 5. Escutar mudanças futuras de sessão sem duplicar a avaliação inicial
        let initialSnapshotConsumed = false;
        unsubscribe = onAuthStateChanged(
          auth,
          async (currentUser) => {
            if (cancelled || !isMountedRef.current) return;
            if (!initialSnapshotConsumed) {
              initialSnapshotConsumed = true;
              return;
            }
            if (loginInFlightRef.current) {
              return;
            }
            await evaluateAdminSession(currentUser, 'auth_change');
          },
          (listenerErr: any) => {
            if (cancelled || !isMountedRef.current) return;
            const { code, message } = mapFirebaseError(listenerErr, 'auth_listener');
            setLastErrorCode(code);
            setError(message);
            setLoading(false);
          }
        );
      } catch (initErr: any) {
        if (!cancelled && isMountedRef.current) {
          const { code, message } = mapFirebaseError(initErr, 'init');
          setLastErrorCode(code);
          setError(message);
        }
      } finally {
        if (!cancelled && isMountedRef.current) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      cancelled = true;
      isMountedRef.current = false;
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [evaluateAdminSession]);

  const login = async (): Promise<{ success: boolean; requires2FA: boolean }> => {
    setError(null);
    setLastErrorCode(null);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLastErrorCode('auth/network-request-failed');
      setError(
        'Erro de comunicação com o Firebase: sem conexão com a internet. Verifique sua rede e tente novamente.'
      );
      return { success: false, requires2FA: false };
    }

    // Verificar bloqueio temporário por tentativas excessivas de 2FA antes de abrir popup
    const lockout = SecuritySessionManager.checkLockout();
    if (lockout.isLocked) {
      setLastErrorCode('2fa/locked-out');
      setError(
        `Falha na autenticação de dois fatores: muitas tentativas incorretas. Por segurança, aguarde ${lockout.remainingSeconds}s antes de tentar novamente.`
      );
      return { success: false, requires2FA: false };
    }

    setIsSigningIn(true);
    loginInFlightRef.current = true;

    try {
      // Chamar signInWithPopup imediatamente dentro do gesto do usuário (sem await anterior)
      const result = await signInWithPopup(auth, googleProvider);
      const evalResult = await evaluateAdminSession(result.user, 'popup');
      return {
        success: evalResult.authorized,
        requires2FA: evalResult.requires2FA,
      };
    } catch (err: any) {
      const { code, message } = mapFirebaseError(err, 'popup');
      if (isMountedRef.current) {
        setLastErrorCode(code);
        setError(message);
      }
      return { success: false, requires2FA: false };
    } finally {
      loginInFlightRef.current = false;
      if (isMountedRef.current) {
        setIsSigningIn(false);
      }
    }
  };

  const loginWithRedirect = async (): Promise<void> => {
    if (!canUseRedirectFallback) {
      setLastErrorCode('auth/operation-not-supported-in-this-environment');
      setError(
        'Redirecionamento Google não suportado dentro de janela incorporada. Permita popups ou abra o site em uma nova aba.'
      );
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLastErrorCode('auth/network-request-failed');
      setError(
        'Erro de comunicação com o Firebase: sem conexão com a internet. Verifique sua rede e tente novamente.'
      );
      return;
    }

    setError(null);
    setLastErrorCode(null);

    const lockout = SecuritySessionManager.checkLockout();
    if (lockout.isLocked) {
      setLastErrorCode('2fa/locked-out');
      setError(
        `Falha na autenticação de dois fatores: muitas tentativas incorretas. Por segurança, aguarde ${lockout.remainingSeconds}s antes de tentar novamente.`
      );
      return;
    }

    setIsSigningIn(true);
    try {
      await authPersistenceReady;
      try {
        sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
      } catch {}
      await signInWithRedirect(auth, googleProvider);
    } catch (err: any) {
      try {
        sessionStorage.removeItem(REDIRECT_PENDING_KEY);
      } catch {}
      const { code, message } = mapFirebaseError(err, 'redirect');
      if (isMountedRef.current) {
        setLastErrorCode(code);
        setError(message);
        setIsSigningIn(false);
      }
    }
  };

  const verify2FACode = async (
    code: string,
    options?: { isBackupCode?: boolean }
  ): Promise<{ success: boolean; error?: string; usedBackupCode?: boolean }> => {
    if (!user || !isAuthorizedAdmin) {
      return {
        success: false,
        error:
          'Falha na autenticação de dois fatores: sessão expirada. Faça login novamente com o Google.',
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        success: false,
        error:
          'Falha na autenticação de dois fatores: erro de comunicação com o Firebase (sem conexão com a internet).',
      };
    }

    const lockout = SecuritySessionManager.checkLockout();
    if (lockout.isLocked) {
      return {
        success: false,
        error: `Falha na autenticação de dois fatores: tentativas bloqueadas temporariamente por segurança. Aguarde ${lockout.remainingSeconds}s.`,
      };
    }

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      return {
        success: false,
        error: options?.isBackupCode
          ? 'Falha na autenticação de dois fatores: informe um código de backup válido.'
          : 'Falha na autenticação de dois fatores: digite os 6 dígitos gerados no Google Authenticator.',
      };
    }

    try {
      const config = await getTwoFactorConfig();
      if (!config || !config.enabled) {
        SecuritySessionManager.setAdminSession(user.uid);
        SecuritySessionManager.resetFailedAttempts();
        setIs2FAEnabled(false);
        setIs2FAVerified(true);
        setIs2FAPending(false);
        return { success: true };
      }

      // Se a leitura do Firestore falhou e caiu no cache booleano offline,
      // NÃO penaliza o contador anti-bruteforce e informa erro específico de comunicação.
      if (config.fromOfflineCache || !config.secret) {
        return {
          success: false,
          error:
            'Falha na autenticação de dois fatores: erro de comunicação com o Firebase ao carregar sua chave 2FA. Verifique sua conexão e tente novamente.',
        };
      }

      if (!options?.isBackupCode) {
        const isTotpValid = verifyTwoFactorToken(config.secret, trimmedCode);
        if (isTotpValid) {
          SecuritySessionManager.setAdminSession(user.uid);
          SecuritySessionManager.resetFailedAttempts();
          setIs2FAVerified(true);
          setIs2FAPending(false);
          setError(null);
          setLastErrorCode(null);
          await LoggerService.logAuthEvent('Autenticação 2FA verificada com sucesso', 'info', {
            method: 'totp',
          });
          return { success: true };
        }
      }

      const isBackupValid = await consumeBackupCode(trimmedCode);
      if (isBackupValid) {
        SecuritySessionManager.setAdminSession(user.uid);
        SecuritySessionManager.resetFailedAttempts();
        setIs2FAVerified(true);
        setIs2FAPending(false);
        setError(null);
        setLastErrorCode(null);
        await LoggerService.logAuthEvent(
          'Autenticação 2FA efetuada via Código de Backup',
          'warn',
          { method: 'backup_code' }
        );
        return { success: true, usedBackupCode: true };
      }

      const failureResult = SecuritySessionManager.recordFailed2FAAttempt();
      if (failureResult.locked) {
        await LoggerService.logAuthEvent(
          'Bloqueio temporário anti-bruteforce ativado no 2FA',
          'critical',
          {
            failedConsecutiveAttempts: 5,
          }
        );
        return {
          success: false,
          error: `Falha na autenticação de dois fatores: muitas tentativas inválidas consecutivas. O acesso foi bloqueado por ${failureResult.waitSeconds} segundos.`,
        };
      }

      return {
        success: false,
        error: options?.isBackupCode
          ? 'Falha na autenticação de dois fatores: código de backup inválido ou já utilizado.'
          : 'Falha na autenticação de dois fatores: código inválido ou expirado. Verifique o horário do celular no Google Authenticator ou use um código de backup.',
      };
    } catch (err: any) {
      const { code: errCode } = mapFirebaseError(err, '2fa');
      if (errCode === 'permission-denied') {
        return {
          success: false,
          error:
            'Falha na autenticação de dois fatores: permissão administrativa negada pelo servidor (permission-denied).',
        };
      }
      return {
        success: false,
        error: `Falha na autenticação de dois fatores: erro de comunicação com o Firebase (${errCode}). Verifique sua conexão e tente novamente.`,
      };
    }
  };

  const cancel2FAPending = async () => {
    evaluationIdRef.current++;
    try {
      SecuritySessionManager.clearAdminSession();
      clearAuthState();
      setError(null);
      setLastErrorCode(null);
      await signOut(auth);
    } catch {
      // Fallback
    }
  };

  const logout = async () => {
    evaluationIdRef.current++;
    try {
      SecuritySessionManager.clearAdminSession();
      clearAuthState();
      setError(null);
      setLastErrorCode(null);
      await signOut(auth);
    } catch {
      // Fallback
    }
  };

  const clearError = () => {
    setError(null);
    setLastErrorCode(null);
  };

  // Admin access is strictly granted ONLY after initial auth restoration (!loading),
  // verified Firestore authorized_admins membership (isAuthorizedAdmin),
  // and 2FA verification (if enabled).
  const isAdmin = Boolean(
    !loading && user && isAuthorizedAdmin && (!is2FAEnabled || is2FAVerified)
  );

  useEffect(() => {
    if (isAdmin && user) {
      const registerFCM = async () => {
        try {
          const token = await requestForToken();
          if (token) {
            await setDoc(
              doc(db, 'fcm_tokens', user.uid),
              {
                token,
                lastUpdated: serverTimestamp(),
              },
              { merge: true }
            );
          }
        } catch {
          // Silent catch
        }
      };

      registerFCM();

      onMessageListener().catch(() => {});
    }
  }, [isAdmin, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSigningIn,
        isAdmin,
        is2FAEnabled,
        is2FAPending,
        is2FAVerified,
        error,
        lastErrorCode,
        canUseRedirectFallback,
        login,
        loginWithRedirect,
        logout,
        verify2FACode,
        cancel2FAPending,
        refresh2FAStatus,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
