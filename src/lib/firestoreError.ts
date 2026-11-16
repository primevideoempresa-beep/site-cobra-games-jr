import { auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isFirestoreQuotaError(error: unknown): boolean {
  if (!error) return false;
  const errObj = error as { code?: unknown; message?: unknown };
  const code = String(errObj?.code || '').toLowerCase();
  const message = String(errObj?.message || error || '');
  return (
    code === 'resource-exhausted' ||
    /quota exceeded|free daily read units|resource_exhausted/i.test(message)
  );
}

export function isFirestoreUnavailableError(error: unknown): boolean {
  if (!error) return false;
  const errObj = error as { code?: unknown; message?: unknown };
  const code = String(errObj?.code || '').toLowerCase();
  const message = String(errObj?.message || error || '');
  return (
    code === 'unavailable' ||
    code === 'network-request-failed' ||
    code === 'failed-precondition' ||
    /client is offline|network|unavailable|failed to fetch/i.test(message)
  );
}

export function getFriendlyFirestoreErrorMessage(error: any, fallback: string): string {
  if (isFirestoreQuotaError(error)) {
    return 'O limite diário de leituras do banco de dados foi atingido temporariamente. Exibindo dados em cache quando disponíveis; a cota é renovada automaticamente.';
  }
  const code = String(error?.code || '');
  if (code === 'permission-denied' || String(error?.message || '').includes('PERMISSION_DENIED')) {
    return 'Permissão negada no servidor. Verifique se sua conta administrativa e o 2FA estão ativos.';
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return 'Falha de conexão com o banco de dados. Tente novamente em instantes.';
  }
  if (code === 'not-found') {
    return 'Registro não encontrado no banco de dados (pode já ter sido excluído).';
  }
  return error?.message ? `${fallback} (${error.message})` : fallback;
}
