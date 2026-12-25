import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { maskEmail } from '../lib/security';
import { LoggerService } from './logger';

export type DeletionRequestStatusCode =
  | 'received'
  | 'verifying_identity'
  | 'in_progress'
  | 'completed'
  | 'rejected';

export type DeletionVerificationStatus = 'pending_verification' | 'verified' | 'failed';

export interface AccountDeletionChecklist {
  firebaseAuthDeleted: boolean;
  firestoreProfileDeleted: boolean;
  cloudProgressDeleted: boolean;
  rewardsCurrencyDeleted: boolean;
  preferencesDeleted: boolean;
  associatedDataDeleted: boolean;
  legalRetentionApplied: boolean;
  legalRetentionReason: string;
}

export interface AccountDeletionRequestRecord {
  id: string;
  protocol: string;
  app: 'raposa_lunar';
  appName: string;
  developer: string;
  fullName: string;
  email: string;
  playerUid?: string;
  additionalNotes?: string;
  confirmedPermanentDeletion: true;
  sourceUrl?: string;
  status: DeletionRequestStatusCode;
  verificationStatus: DeletionVerificationStatus;
  slaDays: number;
  verificationMethod?: string;
  verificationEvidence?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  deletionChecklist?: AccountDeletionChecklist;
  firestorePurgedCount?: number;
  firestorePurgedPaths?: string[];
  adminNotes?: string;
  processedBy?: string;
  completedAt?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface PublicDeletionStatusRecord {
  protocol: string;
  app: 'raposa_lunar';
  status: DeletionRequestStatusCode;
  verificationStatus: DeletionVerificationStatus;
  slaDays: number;
  statusMessage: string;
  createdAt?: any;
  updatedAt?: any;
}

export const RAPOSA_LUNAR_DELETION_SLA_DAYS = 30;
export const DELETION_PROTOCOL_REGEX = /^RL-DEL-[0-9]{8}-[A-Z0-9]{6}$/;
export const DELETION_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RAPOSA_LUNAR_PLAYER_COLLECTIONS = [
  'raposa_lunar_users',
  'raposa_lunar_profiles',
  'raposa_lunar_progress',
  'raposa_lunar_preferences',
  'raposa_lunar_rewards',
  'raposa_lunar_players',
  'users',
] as const;

export const DEFAULT_DELETION_CHECKLIST: AccountDeletionChecklist = {
  firebaseAuthDeleted: false,
  firestoreProfileDeleted: false,
  cloudProgressDeleted: false,
  rewardsCurrencyDeleted: false,
  preferencesDeleted: false,
  associatedDataDeleted: false,
  legalRetentionApplied: false,
  legalRetentionReason: '',
};

export function getPublicStatusMessage(
  status: DeletionRequestStatusCode,
  verificationStatus: DeletionVerificationStatus
): string {
  switch (status) {
    case 'received':
      return 'Solicitação recebida e registrada na fila administrativa. Aguardando verificação de identidade; a conta ainda não foi excluída.';
    case 'verifying_identity':
      return 'Solicitação em análise para verificação de titularidade do e-mail informado. Caso necessário, nossa equipe entrará em contato por e-mail.';
    case 'in_progress':
      return verificationStatus === 'verified'
        ? 'Identidade verificada. A exclusão dos dados vinculados à conta está em execução nos serviços aplicáveis dentro do prazo de até 30 dias.'
        : 'Solicitação em processamento administrativo pela equipe da Cobra Games JR.';
    case 'completed':
      return 'Exclusão concluída após confirmação de identidade. Os dados aplicáveis vinculados à conta foram removidos conforme a política vigente.';
    case 'rejected':
      return 'Solicitação não concluída (por impossibilidade de validar titularidade ou ausência de conta correspondente). Em caso de dúvida, contate suportecobragamesjr@gmail.com.';
    default:
      return 'Solicitação registrada em acompanhamento pela equipe da Cobra Games JR.';
  }
}

export function getStatusLabelPtBr(status: DeletionRequestStatusCode): string {
  switch (status) {
    case 'received':
      return 'Recebida (aguardando validação)';
    case 'verifying_identity':
      return 'Em verificação de identidade';
    case 'in_progress':
      return 'Exclusão em andamento';
    case 'completed':
      return 'Exclusão concluída';
    case 'rejected':
      return 'Não concluída / Indeferida';
    default:
      return status;
  }
}

export function getVerificationLabelPtBr(status: DeletionVerificationStatus): string {
  switch (status) {
    case 'pending_verification':
      return 'Aguardando verificação';
    case 'verified':
      return 'Identidade verificada';
    case 'failed':
      return 'Verificação não confirmada';
    default:
      return status;
  }
}

function randomUpperAlphanumeric(length: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      result += alphabet[bytes[i] % alphabet.length];
    }
    return result;
  }
  for (let i = 0; i < length; i++) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

function generateProtocolCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `RL-DEL-${y}${m}${d}-${randomUpperAlphanumeric(6)}`;
}

function generateRequestDocId(): string {
  const stamp = Date.now().toString(36);
  const rand = randomUpperAlphanumeric(8).toLowerCase();
  return `rldel_${stamp}_${rand}`;
}

function isSafeFirestoreDocId(value: string): boolean {
  return value.length > 0 && value.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(value);
}

export class AccountDeletionService {
  /**
   * Public submission (no authentication required) for Raposa Lunar account deletion.
   * Atomically creates the private PII request record and the zero-PII public protocol status record.
   * Does NOT delete the account immediately and never reports deletion as completed before admin verification.
   */
  static async submitRaposaLunarDeletionRequest(input: {
    fullName: string;
    email: string;
    playerUid?: string;
    additionalNotes?: string;
    confirmedPermanentDeletion: boolean;
  }): Promise<{
    requestId: string;
    protocol: string;
    status: DeletionRequestStatusCode;
    verificationStatus: DeletionVerificationStatus;
    slaDays: number;
  }> {
    const fullName = input.fullName.trim().slice(0, 120);
    const email = input.email.trim().toLowerCase().slice(0, 160);
    const playerUid = (input.playerUid || '').trim().slice(0, 128);
    const additionalNotes = (input.additionalNotes || '').trim().slice(0, 1000);

    if (fullName.length < 2) {
      throw new Error('Informe o nome completo ou nome de usuário (mínimo de 2 caracteres).');
    }
    if (email.length < 5 || !DELETION_EMAIL_REGEX.test(email)) {
      throw new Error('Informe um endereço de e-mail válido cadastrado na conta do Raposa Lunar.');
    }
    if (!input.confirmedPermanentDeletion) {
      throw new Error(
        'Confirme que deseja solicitar a exclusão permanente da sua conta e dos dados associados.'
      );
    }

    const requestId = generateRequestDocId();
    const protocol = generateProtocolCode();
    const sourceUrl = 'https://www.cobragamesjr.com.br/excluir-conta-raposa-lunar';

    const requestPayload = {
      protocol,
      app: 'raposa_lunar' as const,
      appName: 'Raposa Lunar',
      developer: 'Cobra Games JR',
      fullName,
      email,
      playerUid,
      additionalNotes,
      confirmedPermanentDeletion: true,
      sourceUrl,
      status: 'received' as DeletionRequestStatusCode,
      verificationStatus: 'pending_verification' as DeletionVerificationStatus,
      slaDays: RAPOSA_LUNAR_DELETION_SLA_DAYS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const statusPayload = {
      protocol,
      app: 'raposa_lunar' as const,
      status: 'received' as DeletionRequestStatusCode,
      verificationStatus: 'pending_verification' as DeletionVerificationStatus,
      slaDays: RAPOSA_LUNAR_DELETION_SLA_DAYS,
      statusMessage: getPublicStatusMessage('received', 'pending_verification'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'deletion_request_status', protocol), statusPayload);
    batch.set(doc(db, 'account_deletion_requests', requestId), requestPayload);

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `account_deletion_requests/${requestId}`);
    }

    return {
      requestId,
      protocol,
      status: 'received',
      verificationStatus: 'pending_verification',
      slaDays: RAPOSA_LUNAR_DELETION_SLA_DAYS,
    };
  }

  /**
   * Public zero-PII protocol status lookup (no login required).
   */
  static async lookupDeletionRequestStatus(
    rawProtocol: string
  ): Promise<PublicDeletionStatusRecord | null> {
    const protocol = rawProtocol.trim().toUpperCase();
    if (!DELETION_PROTOCOL_REGEX.test(protocol)) {
      throw new Error(
        'Formato de protocolo inválido. Exemplo esperado: RL-DEL-20261225-A7K2B9.'
      );
    }

    const path = `deletion_request_status/${protocol}`;
    try {
      const snap = await getDoc(doc(db, 'deletion_request_status', protocol));
      if (!snap.exists()) {
        return null;
      }
      return snap.data() as PublicDeletionStatusRecord;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  /**
   * Admin-only listing of Raposa Lunar account deletion requests.
   */
  static async listDeletionRequests(): Promise<AccountDeletionRequestRecord[]> {
    const path = 'account_deletion_requests';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AccountDeletionRequestRecord, 'id'>),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  /**
   * Admin-only real Firestore data purge across Raposa Lunar cloud player collections.
   * Locates documents matching the verified user's email or UID and deletes them permanently.
   */
  static async executeFirestoreDataPurge(
    request: AccountDeletionRequestRecord,
    adminEmail: string
  ): Promise<{
    purgedCount: number;
    purgedPaths: string[];
    scannedCollections: string[];
  }> {
    const targetEmail = request.email.trim().toLowerCase();
    const targetUid = (request.playerUid || '').trim();
    const matchedRefs = new Map<string, ReturnType<typeof doc>>();
    const scannedCollections: string[] = [];

    for (const colName of RAPOSA_LUNAR_PLAYER_COLLECTIONS) {
      scannedCollections.push(colName);

      // 1. Direct lookup by UID document ID when provided
      if (targetUid && isSafeFirestoreDocId(targetUid)) {
        try {
          const directRef = doc(db, colName, targetUid);
          const directSnap = await getDoc(directRef);
          if (directSnap.exists()) {
            matchedRefs.set(`${colName}/${directSnap.id}`, directRef);
          }
        } catch {
          // Collection or doc not present / inaccessible; continue scanning remaining collections
        }
      }

      // 2. Query by email field (normalized lowercase and original casing)
      for (const fieldName of ['email', 'userEmail', 'accountEmail'] as const) {
        try {
          const q = query(
            collection(db, colName),
            where(fieldName, '==', targetEmail),
            limit(50)
          );
          const snap = await getDocs(q);
          snap.docs.forEach((d) => {
            matchedRefs.set(`${colName}/${d.id}`, d.ref);
          });
        } catch {
          // Ignore if collection does not exist or lacks documents for that field
        }
      }

      // 3. Query by uid / userId field when provided
      if (targetUid) {
        for (const uidField of ['uid', 'userId', 'playerUid'] as const) {
          try {
            const q = query(
              collection(db, colName),
              where(uidField, '==', targetUid),
              limit(50)
            );
            const snap = await getDocs(q);
            snap.docs.forEach((d) => {
              matchedRefs.set(`${colName}/${d.id}`, d.ref);
            });
          } catch {
            // Ignore non-matching collections
          }
        }
      }
    }

    const entries = Array.from(matchedRefs.entries());
    const purgedPaths: string[] = [];

    // Execute batched permanent deletions in Firestore
    const CHUNK_SIZE = 400;
    for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
      const chunk = entries.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const [, ref] of chunk) {
        batch.delete(ref);
      }
      try {
        await batch.commit();
        for (const [fullPath] of chunk) {
          purgedPaths.push(fullPath);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, chunk[0]?.[0] || 'raposa_lunar_users');
      }
    }

    await LoggerService.log({
      category: 'database',
      level: 'info',
      message: `Varredura e limpeza Firestore executada para protocolo ${request.protocol} (${purgedPaths.length} documento(s) removido(s))`,
      details: {
        protocol: request.protocol,
        targetEmailMasked: maskEmail(targetEmail),
        purgedCount: purgedPaths.length,
        scannedCollections,
      },
      userEmail: adminEmail,
    });

    return {
      purgedCount: purgedPaths.length,
      purgedPaths: purgedPaths.slice(0, 50),
      scannedCollections,
    };
  }

  /**
   * Admin-only update of identity verification, deletion checklist, and status.
   * Atomically updates both account_deletion_requests and deletion_request_status.
   */
  static async updateDeletionRequestProcessing(input: {
    request: AccountDeletionRequestRecord;
    status: DeletionRequestStatusCode;
    verificationStatus: DeletionVerificationStatus;
    verificationMethod: string;
    verificationEvidence: string;
    deletionChecklist: AccountDeletionChecklist;
    firestorePurgedCount: number;
    firestorePurgedPaths: string[];
    adminNotes: string;
    adminEmail: string;
  }): Promise<void> {
    const {
      request,
      status,
      verificationStatus,
      verificationMethod,
      verificationEvidence,
      deletionChecklist,
      firestorePurgedCount,
      firestorePurgedPaths,
      adminNotes,
      adminEmail,
    } = input;

    if (status === 'completed' && verificationStatus !== 'verified') {
      throw new Error(
        'Não é permitido marcar a exclusão como concluída antes de confirmar a verificação de identidade do titular.'
      );
    }

    if (status === 'completed' && !deletionChecklist.firebaseAuthDeleted) {
      throw new Error(
        'Confirme no checklist que a conta no Firebase Authentication foi verificada/excluída antes de concluir o protocolo.'
      );
    }

    const nowIso = new Date().toISOString();
    const maskedAdmin = maskEmail(adminEmail || 'admin').slice(0, 120);

    const sanitizedChecklist: AccountDeletionChecklist = {
      firebaseAuthDeleted: Boolean(deletionChecklist.firebaseAuthDeleted),
      firestoreProfileDeleted: Boolean(deletionChecklist.firestoreProfileDeleted),
      cloudProgressDeleted: Boolean(deletionChecklist.cloudProgressDeleted),
      rewardsCurrencyDeleted: Boolean(deletionChecklist.rewardsCurrencyDeleted),
      preferencesDeleted: Boolean(deletionChecklist.preferencesDeleted),
      associatedDataDeleted: Boolean(deletionChecklist.associatedDataDeleted),
      legalRetentionApplied: Boolean(deletionChecklist.legalRetentionApplied),
      legalRetentionReason: (deletionChecklist.legalRetentionReason || '').trim().slice(0, 500),
    };

    const requestUpdate: Record<string, any> = {
      status,
      verificationStatus,
      verificationMethod: verificationMethod.trim().slice(0, 120),
      verificationEvidence: verificationEvidence.trim().slice(0, 500),
      deletionChecklist: sanitizedChecklist,
      firestorePurgedCount: Math.max(0, Math.min(10000, Math.floor(firestorePurgedCount || 0))),
      firestorePurgedPaths: firestorePurgedPaths.slice(0, 50).map((p) => String(p).slice(0, 200)),
      adminNotes: adminNotes.trim().slice(0, 1500),
      processedBy: maskedAdmin,
      updatedAt: serverTimestamp(),
    };

    if (verificationStatus === 'verified') {
      requestUpdate.verifiedAt = request.verifiedAt || nowIso;
      requestUpdate.verifiedBy = request.verifiedBy || maskedAdmin;
    }

    if (status === 'completed') {
      requestUpdate.completedAt = request.completedAt || nowIso;
    }

    const statusUpdate = {
      status,
      verificationStatus,
      statusMessage: getPublicStatusMessage(status, verificationStatus).slice(0, 300),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.update(doc(db, 'account_deletion_requests', request.id), requestUpdate);
    batch.update(doc(db, 'deletion_request_status', request.protocol), statusUpdate);

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `account_deletion_requests/${request.id}`);
    }

    await LoggerService.log({
      category: 'database',
      level: 'info',
      message: `Solicitação de exclusão Raposa Lunar atualizada: ${request.protocol} -> ${status} (${verificationStatus})`,
      details: {
        requestId: request.id,
        protocol: request.protocol,
        status,
        verificationStatus,
        firestorePurgedCount: requestUpdate.firestorePurgedCount,
      },
      userEmail: adminEmail,
    });
  }
}
