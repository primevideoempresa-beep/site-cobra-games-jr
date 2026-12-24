import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { LoggerService } from './logger';
import { maskEmail } from '../lib/security';
import {
  DEFAULT_LEGAL_DOCUMENTS,
  LEGAL_DOC_MAP,
  LEGAL_EFFECTIVE_ISO,
  LegalDocument,
  LegalDocumentVersion,
  LegalConsentPreferences,
  PrivacyRequestRecord,
  PrivacyRequestScope,
  PrivacyRequestStatus,
  PrivacyRequestType,
  resolveLegalSlug
} from '../data/legalDocuments';

export const CONSENT_STORAGE_KEY_V2 = 'cobra_games_cookie_consent_v2';
export const CONSENT_STORAGE_KEY_LEGACY = 'cobra_games_cookie_consent_v1';
export const CONSENT_UPDATED_EVENT = 'cobra-consent-updated';
export const OPEN_PRIVACY_PREFS_EVENT = 'cobra-open-privacy-preferences';

const LOCAL_DATA_KEYS_TO_CLEAR = [
  'cg_visitor_id',
  'cg_first_visit_ts',
  'cg_dr_play_count',
  'cg_dr_last_played_ts',
  'cg_visitor_synced_v1',
  'kled_3d_best'
];

const SESSION_DATA_KEYS_TO_CLEAR = [
  'cg_session_id',
  'cg_session_synced_v1'
];

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

let cachedDocsMap: Record<string, LegalDocument> | null = null;
let docsLoadedFromFirestore = false;
let docsLoadPromise: Promise<Record<string, LegalDocument>> | null = null;

function safeLocalGet(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

function safeLocalSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Restricted storage environment
  }
}

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${prefix}_${rand}`;
}

function generateLgpdProtocol(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `LGPD-${y}${m}${d}-${suffix}`;
}

export class LegalService {
  // ---------------------------------------------------------------------------
  // 1. CONSENT MANAGEMENT & GOOGLE CONSENT MODE V2
  // ---------------------------------------------------------------------------

  static getSavedConsent(): LegalConsentPreferences | null {
    const raw = safeLocalGet(CONSENT_STORAGE_KEY_V2);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return null;
      return {
        consentId: typeof parsed.consentId === 'string' ? parsed.consentId : generateId('consent'),
        necessary: true,
        analytics: parsed.analytics === true,
        marketing: parsed.marketing === true,
        termsAccepted: parsed.termsAccepted === true,
        termsVersion: typeof parsed.termsVersion === 'string' ? parsed.termsVersion : LEGAL_DOC_MAP['termos-de-uso'].version,
        privacyVersion: typeof parsed.privacyVersion === 'string' ? parsed.privacyVersion : LEGAL_DOC_MAP['politica-de-privacidade'].version,
        cookiesVersion: typeof parsed.cookiesVersion === 'string' ? parsed.cookiesVersion : LEGAL_DOC_MAP['politica-de-cookies'].version,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        source: parsed.source || 'banner'
      };
    } catch {
      return null;
    }
  }

  static hasAnalyticsConsent(): boolean {
    const saved = this.getSavedConsent();
    return saved?.analytics === true;
  }

  static hasMarketingConsent(): boolean {
    const saved = this.getSavedConsent();
    return saved?.marketing === true;
  }

  static hasAcceptedCurrentTerms(currentVersion?: string): boolean {
    const saved = this.getSavedConsent();
    const targetVersion = currentVersion || LEGAL_DOC_MAP['termos-de-uso'].version;
    return Boolean(saved?.termsAccepted && saved.termsVersion === targetVersion);
  }

  static applyGoogleConsentMode(prefs: Pick<LegalConsentPreferences, 'analytics' | 'marketing'>): void {
    if (typeof window === 'undefined') return;
    const analyticsState = prefs.analytics ? 'granted' : 'denied';
    const adState = prefs.marketing ? 'granted' : 'denied';

    try {
      window.dataLayer = window.dataLayer || [];
      if (typeof window.gtag !== 'function') {
        window.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params
          window.dataLayer!.push(arguments);
        };
      }
      window.gtag('consent', 'update', {
        analytics_storage: analyticsState,
        ad_storage: adState,
        ad_user_data: adState,
        ad_personalization: adState,
        functionality_storage: 'granted',
        security_storage: 'granted'
      });
    } catch {
      // Non-fatal in sandboxed contexts
    }
  }

  static async saveConsentPreferences(input: {
    analytics: boolean;
    marketing: boolean;
    termsAccepted?: boolean;
    termsVersion?: string;
    privacyVersion?: string;
    cookiesVersion?: string;
    source: LegalConsentPreferences['source'];
  }): Promise<LegalConsentPreferences> {
    const previous = this.getSavedConsent();
    const consentId = previous?.consentId || generateId('consent');

    const docs = cachedDocsMap || LEGAL_DOC_MAP;
    const termsVersion = input.termsVersion || docs['termos-de-uso']?.version || '3.0.0';
    const privacyVersion = input.privacyVersion || docs['politica-de-privacidade']?.version || '3.0.0';
    const cookiesVersion = input.cookiesVersion || docs['politica-de-cookies']?.version || '3.0.0';

    const record: LegalConsentPreferences = {
      consentId,
      necessary: true,
      analytics: Boolean(input.analytics),
      marketing: Boolean(input.marketing),
      termsAccepted:
        typeof input.termsAccepted === 'boolean'
          ? input.termsAccepted
          : Boolean(previous?.termsAccepted),
      termsVersion,
      privacyVersion,
      cookiesVersion,
      updatedAt: new Date().toISOString(),
      source: input.source
    };

    safeLocalSet(CONSENT_STORAGE_KEY_V2, JSON.stringify(record));
    // Remove legacy v1 key so outdated pre-checked preferences are retired
    try {
      window.localStorage?.removeItem(CONSENT_STORAGE_KEY_LEGACY);
    } catch {
      // ignore
    }

    this.applyGoogleConsentMode(record);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: record }));
    }

    // Persist an immutable anonymized consent proof in Firestore (best effort, never blocks UI)
    const auditDocId = generateId('cns');
    try {
      await setDoc(doc(db, 'legal_consents', auditDocId), {
        consentId: record.consentId.slice(0, 64),
        necessary: true,
        analytics: record.analytics,
        marketing: record.marketing,
        termsAccepted: record.termsAccepted,
        termsVersion: record.termsVersion.slice(0, 32),
        privacyVersion: record.privacyVersion.slice(0, 32),
        cookiesVersion: record.cookiesVersion.slice(0, 32),
        source: record.source,
        createdAt: serverTimestamp()
      });
    } catch {
      // Non-fatal if offline or quota exhausted
    }

    return record;
  }

  static openPrivacyPreferences(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(OPEN_PRIVACY_PREFS_EVENT));
    }
  }

  static clearLocalVisitorData(): { clearedKeys: string[] } {
    const clearedKeys: string[] = [];
    if (typeof window === 'undefined') return { clearedKeys };

    try {
      for (const key of LOCAL_DATA_KEYS_TO_CLEAR) {
        if (window.localStorage.getItem(key) !== null) {
          window.localStorage.removeItem(key);
          clearedKeys.push(key);
        }
      }
      // Also clear per-game display preferences
      const dynamicKeys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('cg_display_mode_') || key.startsWith('cobra_games_catalog'))) {
          dynamicKeys.push(key);
        }
      }
      for (const key of dynamicKeys) {
        window.localStorage.removeItem(key);
        clearedKeys.push(key);
      }
    } catch {
      // Ignore storage access restrictions
    }

    try {
      for (const key of SESSION_DATA_KEYS_TO_CLEAR) {
        if (window.sessionStorage.getItem(key) !== null) {
          window.sessionStorage.removeItem(key);
          clearedKeys.push(key);
        }
      }
    } catch {
      // Ignore storage access restrictions
    }

    return { clearedKeys };
  }

  // ---------------------------------------------------------------------------
  // 2. LEGAL DOCUMENTS & IMMUTABLE VERSIONING
  // ---------------------------------------------------------------------------

  static getDefaultDocuments(): LegalDocument[] {
    return DEFAULT_LEGAL_DOCUMENTS;
  }

  static getDefaultDocument(slug: string): LegalDocument {
    const resolved = resolveLegalSlug(slug);
    return LEGAL_DOC_MAP[resolved] || DEFAULT_LEGAL_DOCUMENTS[0];
  }

  static invalidateCache(): void {
    cachedDocsMap = null;
    docsLoadedFromFirestore = false;
    docsLoadPromise = null;
  }

  static async getAllDocuments(forceRefresh = false): Promise<LegalDocument[]> {
    if (!forceRefresh && cachedDocsMap && docsLoadedFromFirestore) {
      return DEFAULT_LEGAL_DOCUMENTS.map((def) => cachedDocsMap![def.slug] || def);
    }

    if (!forceRefresh && docsLoadPromise) {
      const map = await docsLoadPromise;
      return DEFAULT_LEGAL_DOCUMENTS.map((def) => map[def.slug] || def);
    }

    docsLoadPromise = (async () => {
      const merged: Record<string, LegalDocument> = {};
      for (const def of DEFAULT_LEGAL_DOCUMENTS) {
        merged[def.slug] = { ...def };
      }

      try {
        const snap = await getDocs(collection(db, 'legal_documents'));
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Partial<LegalDocument>;
          const slug = docSnap.id;
          const base = merged[slug];
          if (base && data && Array.isArray(data.sections) && data.sections.length > 0) {
            merged[slug] = {
              ...base,
              title: data.title || base.title,
              shortTitle: data.shortTitle || base.shortTitle,
              version: data.version || base.version,
              publishedAt: data.publishedAt || base.publishedAt,
              updatedAt: data.updatedAt || base.updatedAt,
              summary: data.summary || base.summary,
              legalBasis: Array.isArray(data.legalBasis) ? data.legalBasis : base.legalBasis,
              appliesTo: data.appliesTo || base.appliesTo,
              sections: data.sections,
              lastChangeNote: data.lastChangeNote || base.lastChangeNote,
              updatedBy: data.updatedBy || base.updatedBy
            };
          }
        });
        docsLoadedFromFirestore = true;
      } catch {
        // Graceful fallback to built-in audited documents if offline/quota
      }

      cachedDocsMap = merged;
      docsLoadPromise = null;
      return merged;
    })();

    const map = await docsLoadPromise;
    return DEFAULT_LEGAL_DOCUMENTS.map((def) => map[def.slug] || def);
  }

  static async getDocument(slug: string, forceRefresh = false): Promise<LegalDocument> {
    const resolved = resolveLegalSlug(slug);
    if (!forceRefresh && cachedDocsMap?.[resolved]) {
      return cachedDocsMap[resolved];
    }
    const base = this.getDefaultDocument(resolved);
    try {
      const snap = await getDoc(doc(db, 'legal_documents', resolved));
      if (snap.exists()) {
        const data = snap.data() as Partial<LegalDocument>;
        if (Array.isArray(data.sections) && data.sections.length > 0) {
          const merged: LegalDocument = {
            ...base,
            title: data.title || base.title,
            shortTitle: data.shortTitle || base.shortTitle,
            version: data.version || base.version,
            publishedAt: data.publishedAt || base.publishedAt,
            updatedAt: data.updatedAt || base.updatedAt,
            summary: data.summary || base.summary,
            legalBasis: Array.isArray(data.legalBasis) ? data.legalBasis : base.legalBasis,
            appliesTo: data.appliesTo || base.appliesTo,
            sections: data.sections,
            lastChangeNote: data.lastChangeNote || base.lastChangeNote,
            updatedBy: data.updatedBy || base.updatedBy
          };
          cachedDocsMap = { ...(cachedDocsMap || {}), [resolved]: merged };
          return merged;
        }
      }
    } catch {
      // Fallback to audited default document
    }
    return base;
  }

  static async getDocumentVersions(slug?: string): Promise<LegalDocumentVersion[]> {
    try {
      const versionsRef = collection(db, 'legal_document_versions');
      const q = slug
        ? query(versionsRef, where('slug', '==', resolveLegalSlug(slug)), orderBy('createdAt', 'desc'), limit(50))
        : query(versionsRef, orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LegalDocumentVersion, 'id'>)
      }));
    } catch {
      // Fallback without composite index if needed
      try {
        const snap = await getDocs(query(collection(db, 'legal_document_versions'), limit(100)));
        const targetSlug = slug ? resolveLegalSlug(slug) : null;
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<LegalDocumentVersion, 'id'>) }))
          .filter((v) => !targetSlug || v.slug === targetSlug)
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || 0;
            const tb = b.createdAt?.toMillis?.() || 0;
            return tb - ta;
          });
      } catch {
        return [];
      }
    }
  }

  static async publishDocumentVersion(
    docPayload: LegalDocument,
    changeNote: string,
    adminEmail: string
  ): Promise<{ versionId: string }> {
    const slug = resolveLegalSlug(docPayload.slug);
    const cleanNote = changeNote.trim();
    if (!cleanNote) {
      throw new Error('Informe uma nota de alteração descrevendo o que mudou nesta versão.');
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const maskedPublisher = maskEmail(adminEmail || 'admin');
    const cleanVersion = docPayload.version.trim().slice(0, 32);
    const safeVersionToken = cleanVersion.replace(/[^a-zA-Z0-9_-]/g, '_');
    const versionId = `${slug}_v_${safeVersionToken}_${Date.now()}`.slice(0, 120);

    const serializedDoc = {
      slug,
      title: docPayload.title.trim().slice(0, 180),
      shortTitle: docPayload.shortTitle.trim().slice(0, 80),
      category: docPayload.category,
      version: cleanVersion,
      publishedAt: docPayload.publishedAt || LEGAL_EFFECTIVE_ISO,
      updatedAt: todayIso,
      summary: docPayload.summary.trim().slice(0, 600),
      legalBasis: docPayload.legalBasis.slice(0, 10),
      appliesTo: docPayload.appliesTo.trim().slice(0, 240),
      routePath: docPayload.routePath,
      sections: docPayload.sections,
      lastChangeNote: cleanNote.slice(0, 500),
      updatedBy: maskedPublisher,
      updatedAtServer: serverTimestamp()
    };

    const versionSnapshot = {
      slug,
      title: serializedDoc.title,
      version: serializedDoc.version,
      publishedAt: serializedDoc.publishedAt,
      updatedAt: serializedDoc.updatedAt,
      summary: serializedDoc.summary,
      legalBasis: serializedDoc.legalBasis,
      sections: serializedDoc.sections,
      changeNote: cleanNote.slice(0, 500),
      publishedBy: maskedPublisher,
      createdAt: serverTimestamp()
    };

    try {
      // 1. Create immutable version snapshot FIRST so history is guaranteed never lost
      await setDoc(doc(db, 'legal_document_versions', versionId), versionSnapshot);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `legal_document_versions/${versionId}`);
    }

    try {
      // 2. Update active published legal document
      await setDoc(doc(db, 'legal_documents', slug), serializedDoc);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `legal_documents/${slug}`);
    }

    this.invalidateCache();

    await LoggerService.log({
      category: 'database',
      level: 'info',
      message: `Documento legal publicado: ${slug} (v${cleanVersion})`,
      details: { slug, version: cleanVersion, versionId, changeNote: cleanNote.slice(0, 200) },
      userEmail: adminEmail
    });

    return { versionId };
  }

  static async seedDefaultDocuments(adminEmail: string): Promise<{ seeded: number }> {
    let seeded = 0;
    const maskedPublisher = maskEmail(adminEmail || 'admin');

    for (const def of DEFAULT_LEGAL_DOCUMENTS) {
      const ref = doc(db, 'legal_documents', def.slug);
      const existing = await getDoc(ref).catch(() => null);
      if (existing && existing.exists()) continue;

      const versionId = `${def.slug}_v_${def.version.replace(/[^a-zA-Z0-9_-]/g, '_')}_init`.slice(0, 120);
      await setDoc(doc(db, 'legal_document_versions', versionId), {
        slug: def.slug,
        title: def.title,
        version: def.version,
        publishedAt: def.publishedAt,
        updatedAt: def.updatedAt,
        summary: def.summary,
        legalBasis: def.legalBasis,
        sections: def.sections,
        changeNote: def.lastChangeNote || 'Publicação inicial auditada.',
        publishedBy: maskedPublisher,
        createdAt: serverTimestamp()
      });

      await setDoc(ref, {
        slug: def.slug,
        title: def.title,
        shortTitle: def.shortTitle,
        category: def.category,
        version: def.version,
        publishedAt: def.publishedAt,
        updatedAt: def.updatedAt,
        summary: def.summary,
        legalBasis: def.legalBasis,
        appliesTo: def.appliesTo,
        routePath: def.routePath,
        sections: def.sections,
        lastChangeNote: def.lastChangeNote || 'Publicação inicial auditada.',
        updatedBy: maskedPublisher,
        updatedAtServer: serverTimestamp()
      });
      seeded++;
    }

    if (seeded > 0) {
      this.invalidateCache();
      await LoggerService.log({
        category: 'database',
        level: 'info',
        message: `Documentos jurídicos iniciais sincronizados no Firestore (${seeded})`,
        details: { seeded },
        userEmail: adminEmail
      });
    }

    return { seeded };
  }

  // ---------------------------------------------------------------------------
  // 3. LGPD DATA SUBJECT REQUESTS (DSAR) & CONSENT AUDIT
  // ---------------------------------------------------------------------------

  static async submitPrivacyRequest(input: {
    type: PrivacyRequestType;
    scope: PrivacyRequestScope;
    fullName: string;
    email: string;
    details: string;
    includeVisitorId?: boolean;
  }): Promise<{ protocol: string }> {
    const protocol = generateLgpdProtocol();
    const visitorId = input.includeVisitorId ? safeLocalGet('cg_visitor_id') || '' : '';

    const payload = {
      protocol,
      type: input.type,
      scope: input.scope,
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().toLowerCase().slice(0, 160),
      visitorId: visitorId.slice(0, 128),
      details: input.details.trim().slice(0, 2000),
      status: 'pending' as PrivacyRequestStatus,
      createdAt: serverTimestamp()
    };

    try {
      await addDoc(collection(db, 'privacy_requests'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'privacy_requests');
    }

    return { protocol };
  }

  static async listPrivacyRequests(): Promise<PrivacyRequestRecord[]> {
    try {
      const q = query(collection(db, 'privacy_requests'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PrivacyRequestRecord, 'id'>)
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'privacy_requests');
    }
  }

  static async updatePrivacyRequestStatus(
    requestId: string,
    status: PrivacyRequestStatus,
    adminNotes: string,
    adminEmail: string
  ): Promise<void> {
    try {
      await updateDoc(doc(db, 'privacy_requests', requestId), {
        status,
        adminNotes: adminNotes.trim().slice(0, 1000),
        updatedAt: serverTimestamp()
      });

      await LoggerService.log({
        category: 'database',
        level: 'info',
        message: `Solicitação LGPD atualizada (${requestId} -> ${status})`,
        details: { requestId, status },
        userEmail: adminEmail
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `privacy_requests/${requestId}`);
    }
  }

  static async listConsentRecords(maxCount = 100): Promise<any[]> {
    try {
      const q = query(collection(db, 'legal_consents'), orderBy('createdAt', 'desc'), limit(maxCount));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }
}
