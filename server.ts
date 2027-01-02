import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, App, cert, ServiceAccount } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldPath } from 'firebase-admin/firestore';
import {
  inspectGameZip,
  publishGameZip,
  confirmPublication,
  rollbackPublication,
  restoreLatestGameBackup,
  deletePublishedGameFiles,
  getPublicationRecord,
  listBackupsForSlug,
  withSlugLock,
  safeExtractZip,
  sanitizeSlug,
  isValidSlug,
  isValidPublishId,
  PublishError,
  INITIAL_MAX_ZIP_SIZE_BYTES,
  MAX_ZIP_SIZE_BYTES,
  ACTIVE_MAX_ZIP_SIZE_BYTES,
  DEFAULT_RETAINED_BACKUPS,
} from './server-publisher.js';
import {
  buildServerRobotsTxt,
  buildServerSitemapXml,
  injectSeoIntoHtml,
  mergeGamesForSeo,
  resolveServerRouteSeo,
  type ServerSeoGame,
} from './server-seo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot =
  path.basename(__dirname) === 'server-dist' ? path.resolve(__dirname, '..') : __dirname;
const frontendDistDir = path.resolve(projectRoot, 'dist');

interface FirebaseAppletConfig {
  projectId: string;
  storageBucket: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const configPath = path.join(projectRoot, 'firebase-applet-config.json');
  let fileConfig: Partial<FirebaseAppletConfig> = {};
  if (fs.existsSync(configPath)) {
    fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || fileConfig.projectId || '').trim();
  const storageBucket = (process.env.FIREBASE_STORAGE_BUCKET || fileConfig.storageBucket || '').trim();
  const firestoreDatabaseId = (
    process.env.FIREBASE_DATABASE_ID ||
    fileConfig.firestoreDatabaseId ||
    ''
  ).trim();

  if (!projectId) {
    throw new Error('Firebase projectId não configurado (firebase-applet-config.json ou FIREBASE_PROJECT_ID).');
  }

  return {
    projectId,
    storageBucket,
    firestoreDatabaseId: firestoreDatabaseId || undefined,
  };
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (rawJson) {
    try {
      if (rawJson.startsWith('{')) {
        return JSON.parse(rawJson) as ServiceAccount;
      }
      const decoded = Buffer.from(rawJson, 'base64').toString('utf8');
      return JSON.parse(decoded) as ServiceAccount;
    } catch (err: any) {
      console.error('[Firebase Admin] Falha ao interpretar FIREBASE_SERVICE_ACCOUNT:', err?.message || err);
      return null;
    }
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();

  if (clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey,
    };
  }

  return null;
}

// Initialize Firebase Admin
const firebaseConfig = loadFirebaseAppletConfig();

let firebaseApp: App;
if (!getApps().length) {
  const serviceAccount = parseServiceAccountFromEnv();
  if (serviceAccount) {
    firebaseApp = initializeApp({
      credential: cert(serviceAccount),
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket || undefined,
    });
  } else {
    firebaseApp = initializeApp({
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket || undefined,
    });
  }
} else {
  firebaseApp = getApps()[0];
}

const CANDIDATE_STORAGE_BUCKETS = Array.from(
  new Set(
    [
      (process.env.FIREBASE_STORAGE_BUCKET || '').trim(),
      firebaseConfig.storageBucket,
      `${firebaseConfig.projectId}.firebasestorage.app`,
      `${firebaseConfig.projectId}.appspot.com`,
    ].filter((b): b is string => Boolean(b && b.length > 0))
  )
);

interface StorageState {
  isAvailable: boolean;
  resolvedBucket: string;
  lastCheckedAt: number;
  lastError: string | null;
  candidatesTested: string[];
}

const storageState: StorageState = {
  isAvailable: false,
  resolvedBucket: firebaseConfig.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`,
  lastCheckedAt: 0,
  lastError: null,
  candidatesTested: [],
};

const adminStorage = getStorage(firebaseApp);

function getActiveBucket(bucketName?: string) {
  const name = bucketName || storageState.resolvedBucket;
  return adminStorage.bucket(name);
}

const bucket = getActiveBucket();

// Ensure local directories exist for local asset storage fallback
const localCoversDir = path.join(projectRoot, 'public/assets/covers');
const localBannersDir = path.join(projectRoot, 'public/assets/banners');
if (!fs.existsSync(localCoversDir)) {
  fs.mkdirSync(localCoversDir, { recursive: true });
}
if (!fs.existsSync(localBannersDir)) {
  fs.mkdirSync(localBannersDir, { recursive: true });
}

async function isStorageBucketAvailable(forceRecheck = false): Promise<boolean> {
  const now = Date.now();
  if (!forceRecheck && storageState.lastCheckedAt > 0 && now - storageState.lastCheckedAt < 45000) {
    return storageState.isAvailable;
  }

  storageState.candidatesTested = [...CANDIDATE_STORAGE_BUCKETS];

  for (const candidate of CANDIDATE_STORAGE_BUCKETS) {
    try {
      const b = adminStorage.bucket(candidate);
      const [exists] = await b.exists();
      if (exists) {
        storageState.isAvailable = true;
        storageState.resolvedBucket = candidate;
        storageState.lastCheckedAt = now;
        storageState.lastError = null;
        console.log(`[Storage] Firebase Storage bucket ativo e confirmado: "${candidate}"`);
        return true;
      }
    } catch (err: any) {
      storageState.lastError = err?.message || String(err);
    }
  }

  storageState.isAvailable = false;
  storageState.lastCheckedAt = now;
  storageState.lastError = 'The specified bucket does not exist.';
  return false;
}

function markBucketUnavailable(errorMsg?: string) {
  storageState.isAvailable = false;
  storageState.lastCheckedAt = Date.now();
  if (errorMsg) {
    storageState.lastError = errorMsg;
  }
}

const auth = getAuth(firebaseApp);
const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId)
  : getFirestore(firebaseApp);

// Auto-seed primary admin (Security Pillar: Identity Bootstrap)
async function ensurePrimaryAdmin() {
  try {
    const email = 'primevideoempresa@gmail.com';
    const adminRef = db.collection('authorized_admins').doc(email);
    const snap = await adminRef.get();
    if (!snap.exists) {
      console.log('Initializing primary admin authorization...');
      await adminRef.set({
        role: 'owner',
        addedAt: new Date(),
        verified: true,
      });
      console.log('Primary admin authorized successfully.');
    }
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (
      err?.code === 7 ||
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('Could not load the default credentials')
    ) {
      console.warn(
        'Admin SDK without Firestore IAM credentials in current runtime; client owner bootstrap remains enforced by Firestore Rules.'
      );
    } else {
      console.error('Failed to bootstrap primary admin:', msg);
    }
  }
}

ensurePrimaryAdmin();

const isProd = process.env.NODE_ENV === 'production';
const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.cobragamesjr.com.br',
  'https://cobragamesjr.com.br',
  'https://www.cobragamesjr.com',
  'https://cobragamesjr.com',
  'https://cobra-games-jr.vercel.app',
];

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>(DEFAULT_ALLOWED_ORIGINS);
  if (!isProd) {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
  }

  const appUrlRaw = process.env.APP_URL?.trim();
  if (appUrlRaw) {
    try {
      const parsed = new URL(appUrlRaw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore invalid APP_URL
    }
  }

  const envRaw = [
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.ALLOWED_ORIGINS,
    process.env.CORS_ORIGIN,
  ]
    .filter(Boolean)
    .join(',');

  for (const item of envRaw.split(',')) {
    const normalized = item.trim().replace(/\/+$/, '');
    if (normalized && /^https?:\/\/[^/\s]+$/i.test(normalized)) {
      origins.add(normalized);
    }
  }
  return origins;
}

const allowedOrigins = getAllowedOrigins();

const corsOptions: cors.CorsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  optionsSuccessStatus: 204,
};

const app = express();
const port = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '50mb' }));

// Security guard: never expose internal server files or private config via HTTP
const BLOCKED_INTERNAL_PATH_PATTERNS = [
  /^\/server(?:-(?:publisher|seo))?\.(?:js|ts|mjs|cjs|map)$/i,
  /^\/server-dist(?:\/|$)/i,
  /^\/scripts(?:\/|$)/i,
  /^\/tsconfig(?:\.[^/]+)?\.json$/i,
  /^\/package(?:-lock)?\.json$/i,
  /^\/bun\.lock$/i,
  /^\/vercel\.json$/i,
  /^\/firebase-applet-config\.json$/i,
  /^\/firebase-blueprint\.json$/i,
  /^\/firestore\.rules$/i,
  /^\/storage\.rules$/i,
  /(?:^|\/)\.env(?:\.|$)/i,
  /^\/\.games-backups(?:\/|$)/i,
];

app.use((req, res, next) => {
  const host = req.headers.host || '';
  if (isProd && (host.includes('cobra-games-jr.vercel.app') || host === 'cobragamesjr.com.br' || host === 'cobragamesjr.com')) {
    const targetUrl = `https://www.cobragamesjr.com.br${req.originalUrl}`;
    return res.redirect(301, targetUrl);
  }

  const normalizedPath = (req.path || '/').replace(/\/{2,}/g, '/');
  // In Vite dev mode, static JSON imports (`import cfg from '../../firebase-applet-config.json'`)
  // are requested by the browser as `/firebase-applet-config.json?import` and transformed into JS by Vite.
  const isViteDevJsonModuleImport =
    !isProd &&
    normalizedPath.toLowerCase() === '/firebase-applet-config.json' &&
    Object.prototype.hasOwnProperty.call(req.query, 'import');

  if (!isViteDevJsonModuleImport && BLOCKED_INTERNAL_PATH_PATTERNS.some((pattern) => pattern.test(normalizedPath))) {
    return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
  }

  // Enforce noindex HTTP headers and popup-compatible COOP for private administrative routes
  const lowerPath = normalizedPath.toLowerCase();
  if (lowerPath === '/admin' || lowerPath.startsWith('/admin/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  } else if (lowerPath === '/api' || lowerPath.startsWith('/api/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  return next();
});

const baseGamesDir =
  process.env.GAMES_STORAGE_DIR?.trim() ||
  (isProd ? '/tmp/games' : path.join(projectRoot, 'public', 'games'));
const baseBackupsDir =
  process.env.GAMES_BACKUP_DIR?.trim() ||
  (isProd ? '/tmp/games-backups' : path.join(projectRoot, '.games-backups'));

if (!fs.existsSync(baseGamesDir)) {
  fs.mkdirSync(baseGamesDir, { recursive: true });
}
if (!fs.existsSync(baseBackupsDir)) {
  fs.mkdirSync(baseBackupsDir, { recursive: true });
}

// Setup multer for ZIP uploads
const uploadDir = '/tmp/uploads/';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: MAX_ZIP_SIZE_BYTES }, // Supports up to 1GB architectural limit
});

const uploadChunk = multer({
  dest: uploadDir,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB per chunk maximum (chunks are usually 5MB)
});

interface ResumableSession {
  uploadId: string;
  fileName: string;
  fileSize: number;
  chunkSize: number;
  totalChunks: number;
  title: string;
  slug: string;
  partFilePath: string;
  receivedChunks: Set<number>;
  bytesReceived: number;
  createdAt: number;
  lastActivity: number;
}

const resumableSessions = new Map<string, ResumableSession>();

// Cleanup stale resumable sessions older than 2 hours
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of resumableSessions.entries()) {
    if (now - session.lastActivity > 2 * 60 * 60 * 1000) {
      safeUnlink(session.partFilePath);
      resumableSessions.delete(id);
    }
  }
}, 10 * 60 * 1000);

function safeUnlink(filePath?: string | null) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup failures
  }
}

async function verifyAdminViaUserTokenFirestoreRest(
  idToken: string,
  email: string,
  uid: string
): Promise<boolean> {
  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(databaseId)}/documents/authorized_admins/${encodeURIComponent(email)}`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!resp.ok) return false;
  try {
    const docJson: any = await resp.json();
    const fields = docJson?.fields || {};
    const verified = fields.verified?.booleanValue;
    const docUid = fields.uid?.stringValue;
    if (verified === false) return false;
    if (docUid && docUid !== uid) return false;
    return true;
  } catch {
    return true;
  }
}

function isMissingAdminCredentialsError(err: any): boolean {
  const msg = String(err?.message || '');
  return (
    err?.code === 7 ||
    err?.code === 16 ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED') ||
    msg.includes('Could not load the default credentials') ||
    msg.includes('Unable to detect a Project Id')
  );
}

// Middleware to verify Admin Token (Security Pillar 8)
async function verifyAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Não autorizado. Token ausente.', code: 'AUTH_MISSING_TOKEN' });
  }

  const idToken = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    const email = decodedToken.email?.trim().toLowerCase();

    if (!email || !decodedToken.email_verified) {
      return res.status(403).json({ error: 'Acesso negado. E-mail não verificado.', code: 'AUTH_UNVERIFIED_EMAIL' });
    }

    // Security Pillar: Verify admin identity via Firestore (Dynamic Authorization)
    let isAuthorized = false;
    try {
      const adminDoc = await db.collection('authorized_admins').doc(email).get();
      if (adminDoc.exists) {
        const data = adminDoc.data() || {};
        isAuthorized = data.verified !== false && (!data.uid || data.uid === decodedToken.uid);
      }
    } catch (dbErr: any) {
      if (isMissingAdminCredentialsError(dbErr)) {
        isAuthorized = await verifyAdminViaUserTokenFirestoreRest(idToken, email, decodedToken.uid);
      } else {
        throw dbErr;
      }
    }

    if (!isAuthorized) {
      console.warn('Unauthorized admin attempt blocked.');
      return res.status(403).json({
        error: 'Acesso negado. Esta conta não possui privilégios administrativos.',
        code: 'AUTH_FORBIDDEN',
      });
    }

    (req as any).user = decodedToken;
    next();
  } catch (error) {
    console.error('Auth Error:', error instanceof Error ? error.message : 'Invalid token');
    res.status(401).json({ error: 'Sessão administrativa inválida ou expirada.', code: 'AUTH_INVALID_SESSION' });
  }
}

const hydrationLocks = new Map<string, Promise<boolean>>();

// Helper to ensure game is extracted safely after restarts (Persistence Pillar 2)
async function ensureGameExtracted(slug: string): Promise<boolean> {
  if (!isValidSlug(slug)) return false;

  const targetDir = path.join(baseGamesDir, slug);
  if (fs.existsSync(targetDir) && fs.existsSync(path.join(targetDir, 'index.html'))) {
    return true;
  }

  const existingLock = hydrationLocks.get(slug);
  if (existingLock) {
    return existingLock;
  }

  const hydratePromise = (async () => {
    const rand = crypto.randomBytes(6).toString('hex');
    const localZipPath = path.join('/tmp', `hydrate-${slug}-${rand}.zip`);
    const stagingDir = `${targetDir}.hydrate-${rand}`;

    try {
      const storageAvailable = await isStorageBucketAvailable();
      if (!storageAvailable) return false;

      const remoteFile = getActiveBucket().file(`games/${slug}.zip`);
      const [exists] = await remoteFile.exists();
      if (!exists) return false;

      await remoteFile.download({ destination: localZipPath });
      await safeExtractZip(localZipPath, stagingDir);

      if (!fs.existsSync(path.join(stagingDir, 'index.html'))) {
        return false;
      }

      fs.mkdirSync(path.dirname(targetDir), { recursive: true });
      if (!fs.existsSync(targetDir)) {
        fs.renameSync(stagingDir, targetDir);
      } else {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      }
      return fs.existsSync(path.join(targetDir, 'index.html'));
    } catch (err: any) {
      console.warn(`[Storage] Auto-hidratação indisponível para "${slug}":`, err?.message || err);
      return false;
    } finally {
      safeUnlink(localZipPath);
      if (fs.existsSync(stagingDir)) {
        try {
          fs.rmSync(stagingDir, { recursive: true, force: true });
        } catch {
          // Ignore staging cleanup failure
        }
      }
      hydrationLocks.delete(slug);
    }
  })();

  hydrationLocks.set(slug, hydratePromise);
  return hydratePromise;
}

// API Routes
app.get('/api/health', (_req, res) => {
  return res.status(200).json({
    ok: true,
    status: 'ok',
    service: 'cobra-games-publisher',
    timestamp: new Date().toISOString(),
  });
});

// Shared server-side public catalog cache (dramatically reduces Firestore reads across concurrent visitors)
const SERVER_CATALOG_TTL_MS = Math.max(
  60_000,
  Number(process.env.PUBLIC_CATALOG_CACHE_TTL_MS) || 10 * 60 * 1000
);
const SERVER_CATALOG_GAMES_LIMIT = 100;
const SERVER_CATALOG_BANNERS_LIMIT = 30;

interface ServerPublicCatalogSnapshot {
  games: Array<Record<string, any>>;
  banners: Array<Record<string, any>>;
  hasMore: boolean;
  lastCursorId: string | null;
  cachedAt: number;
}

const serverCatalogState: {
  snapshot: ServerPublicCatalogSnapshot | null;
  inFlight: Promise<ServerPublicCatalogSnapshot | null> | null;
  adminUnavailable: boolean;
  lastQuotaBlockedAt: number;
} = {
  snapshot: null,
  inFlight: null,
  adminUnavailable: false,
  lastQuotaBlockedAt: 0,
};

function invalidateServerCatalogCache() {
  serverCatalogState.snapshot = null;
  serverCatalogState.lastQuotaBlockedAt = 0;
}

function isQuotaExceededError(err: any): boolean {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === '8' ||
    code === 'resource-exhausted' ||
    code === 'resource_exhausted' ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('free daily read units')
  );
}

function projectPublicGame(id: string, data: Record<string, any>) {
  return {
    id,
    title: String(data.title || 'Jogo sem título'),
    stats: String(data.stats || ''),
    description: typeof data.description === 'string' ? data.description : undefined,
    category: String(data.category || 'Geral'),
    image: typeof data.image === 'string' ? data.image : undefined,
    icon: typeof data.icon === 'string' ? data.icon : undefined,
    isFeatured: Boolean(data.isFeatured),
    isUnderMaintenance: Boolean(data.isUnderMaintenance),
    maintenanceMessage:
      typeof data.maintenanceMessage === 'string' ? data.maintenanceMessage : undefined,
    playStoreUrl: typeof data.playStoreUrl === 'string' ? data.playStoreUrl : undefined,
    appStoreUrl: typeof data.appStoreUrl === 'string' ? data.appStoreUrl : undefined,
    iframeUrl: typeof data.iframeUrl === 'string' ? data.iframeUrl : undefined,
    displayMode: typeof data.displayMode === 'string' ? data.displayMode : undefined,
    version: typeof data.version === 'string' ? data.version : undefined,
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : undefined,
    active: data.active !== false,
  };
}

function projectPublicBanner(id: string, data: Record<string, any>) {
  return {
    id,
    badge: String(data.badge || ''),
    badgeColor: String(data.badgeColor || 'blue'),
    badgeIcon:
      data.badgeIcon === 'flame' || data.badgeIcon === 'grid' || data.badgeIcon === 'sparkles'
        ? data.badgeIcon
        : 'sparkles',
    title: String(data.title || ''),
    highlight: String(data.highlight || ''),
    description: String(data.description || ''),
    imageUrl: String(data.imageUrl || ''),
    targetId: String(data.targetId || 'jogos'),
    ctaText: String(data.ctaText || 'Ver Jogo'),
    category: String(data.category || 'Todos'),
    active: data.active !== false,
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : undefined,
  };
}

app.get('/api/public/catalog', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (serverCatalogState.adminUnavailable) {
    return res.status(200).json({ available: false, reason: 'no_admin_credentials' });
  }

  const now = Date.now();
  const cached = serverCatalogState.snapshot;
  if (cached && now - cached.cachedAt < SERVER_CATALOG_TTL_MS) {
    return res.status(200).json({
      available: true,
      games: cached.games,
      banners: cached.banners,
      hasMore: cached.hasMore,
      lastCursorId: cached.lastCursorId,
      cachedAt: cached.cachedAt,
      stale: false,
    });
  }

  // Avoid hammering Firestore repeatedly right after a quota error if we have stale cache
  if (
    cached &&
    serverCatalogState.lastQuotaBlockedAt > 0 &&
    now - serverCatalogState.lastQuotaBlockedAt < 60_000
  ) {
    return res.status(200).json({
      available: true,
      games: cached.games,
      banners: cached.banners,
      hasMore: cached.hasMore,
      lastCursorId: cached.lastCursorId,
      cachedAt: cached.cachedAt,
      stale: true,
    });
  }

  if (!serverCatalogState.inFlight) {
    serverCatalogState.inFlight = (async (): Promise<ServerPublicCatalogSnapshot | null> => {
      const [gamesSnap, bannersSnap] = await Promise.all([
        db
          .collection('games')
          .orderBy(FieldPath.documentId())
          .limit(SERVER_CATALOG_GAMES_LIMIT + 1)
          .get(),
        db
          .collection('banners')
          .orderBy(FieldPath.documentId())
          .limit(SERVER_CATALOG_BANNERS_LIMIT)
          .get(),
      ]);

      const hasMore = gamesSnap.docs.length > SERVER_CATALOG_GAMES_LIMIT;
      const pageGameDocs = hasMore
        ? gamesSnap.docs.slice(0, SERVER_CATALOG_GAMES_LIMIT)
        : gamesSnap.docs;
      const lastCursorId =
        pageGameDocs.length > 0 ? pageGameDocs[pageGameDocs.length - 1].id : null;

      const games = pageGameDocs
        .map((d) => projectPublicGame(d.id, d.data() || {}))
        .filter((g) => g.active !== false);

      const banners = bannersSnap.docs
        .map((d) => projectPublicBanner(d.id, d.data() || {}))
        .filter((b) => b.active !== false);

      const snapshot: ServerPublicCatalogSnapshot = {
        games,
        banners,
        hasMore,
        lastCursorId,
        cachedAt: Date.now(),
      };
      serverCatalogState.snapshot = snapshot;
      serverCatalogState.lastQuotaBlockedAt = 0;
      return snapshot;
    })();
  }

  try {
    const fresh = await serverCatalogState.inFlight;
    if (!fresh) {
      return res.status(200).json({ available: false, reason: 'unavailable' });
    }
    return res.status(200).json({
      available: true,
      games: fresh.games,
      banners: fresh.banners,
      hasMore: fresh.hasMore,
      lastCursorId: fresh.lastCursorId,
      cachedAt: fresh.cachedAt,
      stale: false,
    });
  } catch (err: any) {
    if (isMissingAdminCredentialsError(err)) {
      serverCatalogState.adminUnavailable = true;
      return res.status(200).json({ available: false, reason: 'no_admin_credentials' });
    }

    const quotaExceeded = isQuotaExceededError(err);
    if (quotaExceeded) {
      serverCatalogState.lastQuotaBlockedAt = Date.now();
    }

    if (cached) {
      return res.status(200).json({
        available: true,
        games: cached.games,
        banners: cached.banners,
        hasMore: cached.hasMore,
        lastCursorId: cached.lastCursorId,
        cachedAt: cached.cachedAt,
        stale: true,
      });
    }

    return res.status(200).json({
      available: false,
      reason: quotaExceeded ? 'quota_exceeded' : 'firestore_unavailable',
    });
  } finally {
    serverCatalogState.inFlight = null;
  }
});

app.post('/api/public/catalog/invalidate', verifyAdmin, (_req, res) => {
  invalidateServerCatalogCache();
  return res.status(200).json({ success: true, invalidatedAt: Date.now() });
});

async function getServerCatalogGamesForSeo(): Promise<{
  games: ServerSeoGame[];
  catalogLoaded: boolean;
}> {
  const now = Date.now();
  const cached = serverCatalogState.snapshot;
  if (cached && now - cached.cachedAt < SERVER_CATALOG_TTL_MS) {
    return {
      games: mergeGamesForSeo(cached.games as ServerSeoGame[]),
      catalogLoaded: true,
    };
  }

  if (serverCatalogState.adminUnavailable) {
    return { games: mergeGamesForSeo(null), catalogLoaded: false };
  }

  if (
    cached &&
    serverCatalogState.lastQuotaBlockedAt > 0 &&
    now - serverCatalogState.lastQuotaBlockedAt < 60_000
  ) {
    return {
      games: mergeGamesForSeo(cached.games as ServerSeoGame[]),
      catalogLoaded: true,
    };
  }

  try {
    const [gamesSnap, bannersSnap] = await Promise.all([
      db
        .collection('games')
        .orderBy(FieldPath.documentId())
        .limit(SERVER_CATALOG_GAMES_LIMIT + 1)
        .get(),
      db
        .collection('banners')
        .orderBy(FieldPath.documentId())
        .limit(SERVER_CATALOG_BANNERS_LIMIT)
        .get(),
    ]);

    const hasMore = gamesSnap.docs.length > SERVER_CATALOG_GAMES_LIMIT;
    const pageGameDocs = hasMore
      ? gamesSnap.docs.slice(0, SERVER_CATALOG_GAMES_LIMIT)
      : gamesSnap.docs;
    const lastCursorId =
      pageGameDocs.length > 0 ? pageGameDocs[pageGameDocs.length - 1].id : null;

    const games = pageGameDocs
      .map((d) => projectPublicGame(d.id, d.data() || {}))
      .filter((g) => g.active !== false);

    const banners = bannersSnap.docs
      .map((d) => projectPublicBanner(d.id, d.data() || {}))
      .filter((b) => b.active !== false);

    serverCatalogState.snapshot = {
      games,
      banners,
      hasMore,
      lastCursorId,
      cachedAt: Date.now(),
    };
    serverCatalogState.lastQuotaBlockedAt = 0;

    return {
      games: mergeGamesForSeo(games as ServerSeoGame[]),
      catalogLoaded: true,
    };
  } catch (err: any) {
    if (isMissingAdminCredentialsError(err)) {
      serverCatalogState.adminUnavailable = true;
    } else if (isQuotaExceededError(err)) {
      serverCatalogState.lastQuotaBlockedAt = Date.now();
    }
    if (cached) {
      return {
        games: mergeGamesForSeo(cached.games as ServerSeoGame[]),
        catalogLoaded: true,
      };
    }
    return { games: mergeGamesForSeo(null), catalogLoaded: false };
  }
}

// Technical SEO: Dynamic robots.txt, sitemap.xml, ads.txt e app-ads.txt
app.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  return res.status(200).send(buildServerRobotsTxt());
});

app.get('/ads.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  const candidates = isProd
    ? [path.join(frontendDistDir, 'ads.txt'), path.join(projectRoot, 'public', 'ads.txt')]
    : [path.join(projectRoot, 'public', 'ads.txt'), path.join(frontendDistDir, 'ads.txt')];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return res.status(200).send(fs.readFileSync(candidate, 'utf8'));
    }
  }
  return res.status(200).send('google.com, pub-1904606241079440, DIRECT, f08c47fec0942fa0\n');
});

app.get('/app-ads.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  const candidates = isProd
    ? [path.join(frontendDistDir, 'app-ads.txt'), path.join(projectRoot, 'public', 'app-ads.txt')]
    : [path.join(projectRoot, 'public', 'app-ads.txt'), path.join(frontendDistDir, 'app-ads.txt')];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return res.status(200).send(fs.readFileSync(candidate, 'utf8'));
    }
  }
  return res.status(200).send('google.com, pub-1904606241079440, DIRECT, f08c47fec0942fa0\n');
});

app.get('/sitemap.xml', async (_req, res) => {
  try {
    const { games } = await getServerCatalogGamesForSeo();
    const xml = buildServerSitemapXml(games);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    return res.status(200).send(xml);
  } catch {
    const xml = buildServerSitemapXml(null);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    return res.status(200).send(xml);
  }
});

async function restoreRemoteStorageZip(context: {
  slug: string;
  publishId: string;
  hadPreviousRemote: boolean;
  remoteBackupPath: string | null;
  remoteDestination: string;
}): Promise<void> {
  const { hadPreviousRemote, remoteBackupPath, remoteDestination } = context;
  const storageAvailable = await isStorageBucketAvailable();
  if (!storageAvailable) return;

  const activeBucket = getActiveBucket();
  if (hadPreviousRemote && remoteBackupPath) {
    const backupFile = activeBucket.file(remoteBackupPath);
    const [backupExists] = await backupFile.exists();
    if (!backupExists) {
      throw new PublishError(
        `Backup remoto não encontrado em ${remoteBackupPath}.`,
        404,
        'REMOTE_BACKUP_MISSING'
      );
    }
    await backupFile.copy(activeBucket.file(remoteDestination));
    return;
  }

  if (!hadPreviousRemote) {
    await activeBucket
      .file(remoteDestination)
      .delete({ ignoreNotFound: true })
      .catch(() => {});
  }
}

app.post('/api/games/upload', verifyAdmin, upload.single('zip'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Nenhum arquivo ZIP enviado.', code: 'MISSING_FILE' });
  }

  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!rawTitle) {
    safeUnlink(req.file.path);
    return res.status(400).json({ success: false, error: 'Título do jogo é obrigatório.', code: 'MISSING_TITLE' });
  }

  const slug = sanitizeSlug(rawTitle);
  const publishId = `pub-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const destination = `games/${slug}.zip`;
  const backupDestination = `games/.backups/${slug}/${publishId}.zip`;
  let compiledZipPath: string | null = null;
  let storageUploaded = false;
  let storageBackupCreated = false;
  let hadPreviousRemote = false;

  try {
    const result = await withSlugLock(slug, publishId, async () => {
      return publishGameZip({
        zipPath: req.file!.path,
        slug,
        baseGamesDir,
        backupsDir: baseBackupsDir,
        fileSize: req.file!.size,
        publishId,
        lockToken: publishId,
        onBeforeLocalCommit: async ({ compiledZipPath: zipToUpload }) => {
          const storageAvailable = await isStorageBucketAvailable();
          if (!storageAvailable) {
            console.warn(
              `[Storage] Firebase Storage indisponível (bucket "${storageState.resolvedBucket}" não encontrado). O jogo "${slug}" será publicado localmente.`
            );
            return {
              hadPreviousRemote: false,
              remoteBackupPath: null,
              remoteDestination: destination,
            };
          }

          const activeBucket = getActiveBucket();
          const remoteFile = activeBucket.file(destination);
          // Optional backup of existing remote ZIP before replacement
          try {
            const [exists] = await remoteFile.exists();
            if (exists) {
              hadPreviousRemote = true;
              await remoteFile.copy(activeBucket.file(backupDestination));
              const [backupVerified] = await activeBucket.file(backupDestination).exists();
              if (backupVerified) {
                storageBackupCreated = true;
              }
            }
          } catch (backupErr: any) {
            const msg = String(backupErr?.message || backupErr);
            console.warn(`[Storage] Não foi possível criar backup remoto para ${slug}:`, msg);
          }

          try {
            await activeBucket.upload(zipToUpload, {
              destination,
              metadata: {
                contentType: 'application/zip',
                cacheControl: 'public, max-age=31536000',
              },
            });
            storageUploaded = true;
          } catch (storageErr: any) {
            const msg = String(storageErr?.message || storageErr);
            console.warn(`[Storage] Falha ao sincronizar ${destination} no Firebase Storage:`, msg);
            markBucketUnavailable(msg);
            if (storageBackupCreated) {
              try {
                await activeBucket.file(backupDestination).copy(activeBucket.file(destination));
              } catch (restoreErr: any) {
                console.error(`[Storage] Falha ao restaurar ${destination}:`, restoreErr?.message || restoreErr);
              }
            }
          }

          return {
            hadPreviousRemote,
            remoteBackupPath: storageBackupCreated ? backupDestination : null,
            remoteDestination: destination,
          };
        },
      });
    });

    compiledZipPath = result.compiledZipPath;
    invalidateServerCatalogCache();

    const storageWarning = storageUploaded
      ? undefined
      : `O bucket do Firebase Storage (${storageState.resolvedBucket}) não foi encontrado no projeto Firebase "${firebaseConfig.projectId}". O jogo foi publicado e está 100% ativo localmente. Para ativar backups na nuvem, acesse o Console do Firebase e ative o Cloud Storage.`;

    return res.json({
      success: true,
      publishId: result.publishId,
      status: result.state,
      hasPreviousVersion: result.hadPreviousLocal || storageBackupCreated,
      backupPreserved: true,
      slug: result.slug,
      iframeUrl: result.iframeUrl,
      projectType: result.projectType,
      projectTypeLabel: result.projectTypeLabel,
      compiled: result.compiled,
      storageSynced: storageUploaded,
      storageWarning,
      warnings: result.warnings,
    });
  } catch (err: any) {
    // If Storage was updated but local commit failed afterwards, restore previous Storage ZIP
    if (storageUploaded) {
      try {
        await restoreRemoteStorageZip({
          slug,
          publishId,
          hadPreviousRemote: storageBackupCreated,
          remoteBackupPath: storageBackupCreated ? backupDestination : null,
          remoteDestination: destination,
        });
        console.log(`[Storage] Estado remoto de ${destination} restaurado após falha no commit local.`);
      } catch (restoreErr: any) {
        console.error(`[Storage] Falha ao restaurar backup ${backupDestination}:`, restoreErr?.message || restoreErr);
      }
    }

    if (err instanceof PublishError) {
      console.error(`[PublishError] (${err.code}) ${err.message}`);
      return res.status(err.status).json({
        success: false,
        publishId,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }

    console.error('Upload/Publish unexpected error:', err);
    return res.status(500).json({
      success: false,
      publishId,
      error: 'Erro interno ao processar e publicar o jogo.',
      code: 'UPLOAD_FAILED',
      details: err?.message,
    });
  } finally {
    // IMPORTANT: Do NOT delete remote backupDestination or localBackupDir here!
    // Backups remain preserved until explicit Firestore confirmation and controlled retention cleanup.
    safeUnlink(req.file?.path);
    safeUnlink(compiledZipPath);
  }
});

// =========================================================================
// RESUMABLE CHUNKED UPLOADS (Supports 500MB initial & up to 1GB architectural limit)
// =========================================================================

// Initialize a resumable upload session
app.post('/api/upload/resumable/init', verifyAdmin, async (req, res) => {
  req.setTimeout(30 * 60 * 1000);
  res.setTimeout(30 * 60 * 1000);

  const { fileName, fileSize, title, chunkSize: customChunkSize } = req.body || {};
  if (!fileName || typeof fileName !== 'string' || !fileName.toLowerCase().endsWith('.zip')) {
    return res.status(400).json({ error: 'Arquivo ZIP com extensão .zip obrigatório.', code: 'INVALID_FILE_NAME' });
  }

  const numSize = Number(fileSize);
  if (!Number.isFinite(numSize) || numSize <= 0) {
    return res.status(400).json({ error: 'Tamanho de arquivo inválido.', code: 'INVALID_FILE_SIZE' });
  }

  if (numSize > MAX_ZIP_SIZE_BYTES) {
    return res.status(413).json({
      error: `O arquivo excede o limite arquitetural máximo de ${Math.round(MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB (1 GB).`,
      code: 'FILE_TOO_LARGE',
      maxAllowed: MAX_ZIP_SIZE_BYTES,
    });
  }

  if (numSize > ACTIVE_MAX_ZIP_SIZE_BYTES) {
    return res.status(413).json({
      error: `O arquivo excede o limite ativo de upload de ${Math.round(ACTIVE_MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB.`,
      code: 'FILE_TOO_LARGE',
      maxAllowed: ACTIVE_MAX_ZIP_SIZE_BYTES,
    });
  }

  const rawTitle = typeof title === 'string' ? title.trim() : '';
  if (!rawTitle) {
    return res.status(400).json({ error: 'Título do jogo é obrigatório.', code: 'MISSING_TITLE' });
  }

  const uploadId = `rupl_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  // Standard chunk size: 5 MB (or custom between 1MB and 20MB)
  const chunkSize = Number(customChunkSize) >= 1024 * 1024 && Number(customChunkSize) <= 20 * 1024 * 1024
    ? Number(customChunkSize)
    : 5 * 1024 * 1024;
  const totalChunks = Math.ceil(numSize / chunkSize);
  const partFilePath = path.join(uploadDir, `${uploadId}.part`);

  try {
    // Create pre-allocated/empty staging part file
    fs.writeFileSync(partFilePath, Buffer.alloc(0));

    const session: ResumableSession = {
      uploadId,
      fileName,
      fileSize: numSize,
      chunkSize,
      totalChunks,
      title: rawTitle,
      slug: sanitizeSlug(rawTitle),
      partFilePath,
      receivedChunks: new Set<number>(),
      bytesReceived: 0,
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };
    resumableSessions.set(uploadId, session);

    return res.json({
      success: true,
      uploadId,
      chunkSize,
      totalChunks,
      fileSize: numSize,
      maxAllowed: ACTIVE_MAX_ZIP_SIZE_BYTES,
      slug: session.slug,
    });
  } catch (initErr: any) {
    safeUnlink(partFilePath);
    console.error('[ResumableInit] Falha ao inicializar sessão:', initErr);
    return res.status(500).json({ error: 'Falha ao inicializar sessão de upload.', code: 'INIT_FAILED', details: initErr?.message });
  }
});

// Upload an individual chunk (5MB-10MB) directly to disk
app.post('/api/upload/resumable/chunk', verifyAdmin, uploadChunk.single('chunk'), async (req, res) => {
  req.setTimeout(30 * 60 * 1000);
  res.setTimeout(30 * 60 * 1000);

  const uploadId = String(req.body?.uploadId || req.query?.uploadId || '');
  const chunkIndex = parseInt(String(req.body?.chunkIndex ?? req.query?.chunkIndex ?? ''), 10);
  const offset = parseInt(String(req.body?.offset ?? req.query?.offset ?? ''), 10);

  const session = resumableSessions.get(uploadId);
  if (!session) {
    safeUnlink(req.file?.path);
    return res.status(404).json({ error: 'Sessão de upload não encontrada ou expirada.', code: 'SESSION_NOT_FOUND' });
  }

  if (!req.file || !fs.existsSync(req.file.path)) {
    return res.status(400).json({ error: 'Chunk não recebido.', code: 'MISSING_CHUNK' });
  }

  try {
    const chunkBytes = fs.readFileSync(req.file.path);
    const fd = fs.openSync(session.partFilePath, 'r+');
    fs.writeSync(fd, chunkBytes, 0, chunkBytes.length, offset);
    fs.closeSync(fd);

    if (!session.receivedChunks.has(chunkIndex)) {
      session.receivedChunks.add(chunkIndex);
      session.bytesReceived += chunkBytes.length;
    }
    session.lastActivity = Date.now();

    safeUnlink(req.file.path);

    const percent = Math.min(100, Math.round((session.bytesReceived / session.fileSize) * 100));
    return res.json({
      success: true,
      chunkIndex,
      bytesReceived: session.bytesReceived,
      totalBytes: session.fileSize,
      percent,
    });
  } catch (err: any) {
    safeUnlink(req.file?.path);
    console.error('[ResumableChunk] Falha ao gravar chunk:', err);
    return res.status(500).json({ error: 'Erro ao gravar parte do arquivo.', code: 'CHUNK_WRITE_ERROR', details: err?.message });
  }
});

// Query upload progress and resume state
app.get('/api/upload/resumable/status/:uploadId', verifyAdmin, (req, res) => {
  const uploadId = req.params.uploadId;
  const session = resumableSessions.get(uploadId);
  if (!session) {
    return res.status(404).json({ error: 'Sessão não encontrada.', code: 'SESSION_NOT_FOUND' });
  }
  const percent = Math.min(100, Math.round((session.bytesReceived / session.fileSize) * 100));
  return res.json({
    uploadId,
    fileSize: session.fileSize,
    bytesReceived: session.bytesReceived,
    totalChunks: session.totalChunks,
    receivedCount: session.receivedChunks.size,
    percent,
    completed: session.receivedChunks.size >= session.totalChunks,
  });
});

// Complete upload, process, extract and publish the game
app.post('/api/upload/resumable/complete', verifyAdmin, async (req, res) => {
  req.setTimeout(30 * 60 * 1000);
  res.setTimeout(30 * 60 * 1000);

  const { uploadId } = req.body || {};
  const session = resumableSessions.get(uploadId);
  if (!session) {
    return res.status(404).json({ error: 'Sessão não encontrada ou expirada.', code: 'SESSION_NOT_FOUND' });
  }

  if (session.receivedChunks.size < session.totalChunks) {
    return res.status(400).json({
      error: `Upload incompleto. Recebidos ${session.receivedChunks.size} de ${session.totalChunks} partes.`,
      code: 'UPLOAD_INCOMPLETE',
      receivedCount: session.receivedChunks.size,
      totalChunks: session.totalChunks,
    });
  }

  const finalZipPath = path.join(uploadDir, `${uploadId}.zip`);
  fs.renameSync(session.partFilePath, finalZipPath);
  resumableSessions.delete(uploadId);

  const slug = session.slug;
  const publishId = `pub-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const destination = `games/${slug}.zip`;
  const backupDestination = `games/.backups/${slug}/${publishId}.zip`;
  let compiledZipPath: string | null = null;
  let storageUploaded = false;
  let storageBackupCreated = false;
  let hadPreviousRemote = false;

  try {
    const result = await withSlugLock(slug, publishId, async () => {
      return publishGameZip({
        zipPath: finalZipPath,
        slug,
        baseGamesDir,
        backupsDir: baseBackupsDir,
        fileSize: session.fileSize,
        publishId,
        lockToken: publishId,
        onBeforeLocalCommit: async ({ compiledZipPath: zipToUpload }) => {
          const storageAvailable = await isStorageBucketAvailable();
          if (!storageAvailable) {
            console.warn(`[Storage] Firebase Storage indisponível. O jogo "${slug}" será publicado localmente.`);
            return {
              hadPreviousRemote: false,
              remoteBackupPath: null,
              remoteDestination: destination,
            };
          }

          const activeBucket = getActiveBucket();
          const remoteFile = activeBucket.file(destination);
          try {
            const [exists] = await remoteFile.exists();
            if (exists) {
              hadPreviousRemote = true;
              await remoteFile.copy(activeBucket.file(backupDestination));
              const [backupVerified] = await activeBucket.file(backupDestination).exists();
              if (backupVerified) storageBackupCreated = true;
            }
          } catch (backupErr: any) {
            console.warn(`[Storage] Falha no backup remoto de ${slug}:`, backupErr?.message || backupErr);
          }

          try {
            await activeBucket.upload(zipToUpload, {
              destination,
              metadata: {
                contentType: 'application/zip',
                cacheControl: 'public, max-age=31536000',
              },
            });
            storageUploaded = true;
          } catch (storageErr: any) {
            console.warn(`[Storage] Falha ao enviar para Storage ${destination}:`, storageErr?.message || storageErr);
            markBucketUnavailable(storageErr?.message || String(storageErr));
          }

          return {
            hadPreviousRemote,
            remoteBackupPath: storageBackupCreated ? backupDestination : null,
            remoteDestination: destination,
          };
        },
      });
    });

    compiledZipPath = result.compiledZipPath;
    invalidateServerCatalogCache();

    const storageWarning = storageUploaded
      ? undefined
      : `O bucket do Firebase Storage (${storageState.resolvedBucket}) não foi encontrado no projeto Firebase "${firebaseConfig.projectId}". O jogo foi publicado e está 100% ativo localmente.`;

    return res.json({
      success: true,
      publishId: result.publishId,
      status: result.state,
      hasPreviousVersion: result.hadPreviousLocal || storageBackupCreated,
      backupPreserved: true,
      slug: result.slug,
      iframeUrl: result.iframeUrl,
      projectType: result.projectType,
      projectTypeLabel: result.projectTypeLabel,
      compiled: result.compiled,
      storageSynced: storageUploaded,
      storageWarning,
      warnings: result.warnings,
    });
  } catch (publishErr: any) {
    console.error('[ResumableComplete] Erro ao processar publicação:', publishErr);
    if (publishErr instanceof PublishError) {
      return res.status(publishErr.status).json({
        success: false,
        error: publishErr.message,
        code: publishErr.code,
        details: publishErr.details,
      });
    }
    return res.status(500).json({
      success: false,
      error: 'Erro interno ao processar e publicar o pacote ZIP.',
      code: 'PUBLISH_FAILED',
      details: publishErr?.message || String(publishErr),
    });
  } finally {
    safeUnlink(finalZipPath);
    safeUnlink(compiledZipPath);
  }
});

// Process and extract game package directly uploaded to Firebase Storage
app.post('/api/games/process-storage-package', verifyAdmin, async (req, res) => {
  req.setTimeout(30 * 60 * 1000);
  res.setTimeout(30 * 60 * 1000);

  const { storagePath, title, slug: customSlug } = req.body || {};
  if (!storagePath || typeof storagePath !== 'string') {
    return res.status(400).json({ error: 'Caminho no Firebase Storage obrigatório.', code: 'MISSING_STORAGE_PATH' });
  }

  const rawTitle = typeof title === 'string' ? title.trim() : '';
  if (!rawTitle) {
    return res.status(400).json({ error: 'Título do jogo obrigatório.', code: 'MISSING_TITLE' });
  }

  const slug = customSlug || sanitizeSlug(rawTitle);
  const publishId = `pub-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const tmpZipPath = path.join(uploadDir, `storage-proc-${slug}-${publishId}.zip`);

  try {
    const storageAvailable = await isStorageBucketAvailable();
    if (!storageAvailable) {
      return res.status(503).json({ error: 'Firebase Storage indisponível no servidor.', code: 'STORAGE_UNAVAILABLE' });
    }

    const activeBucket = getActiveBucket();
    const remoteFile = activeBucket.file(storagePath);
    const [exists] = await remoteFile.exists();
    if (!exists) {
      return res.status(404).json({ error: `Arquivo "${storagePath}" não encontrado no Firebase Storage.`, code: 'REMOTE_FILE_NOT_FOUND' });
    }

    const [metadata] = await remoteFile.getMetadata();
    const fileSize = Number(metadata.size) || 0;

    if (fileSize > MAX_ZIP_SIZE_BYTES) {
      return res.status(413).json({
        error: `O arquivo no Storage excede o limite arquitetural de ${Math.round(MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB.`,
        code: 'FILE_TOO_LARGE',
      });
    }

    // Stream directly from Firebase Storage to disk - zero RAM bloat!
    await new Promise<void>((resolve, reject) => {
      remoteFile
        .createReadStream()
        .on('error', reject)
        .pipe(fs.createWriteStream(tmpZipPath))
        .on('finish', () => resolve())
        .on('error', reject);
    });

    const result = await withSlugLock(slug, publishId, async () => {
      return publishGameZip({
        zipPath: tmpZipPath,
        slug,
        baseGamesDir,
        backupsDir: baseBackupsDir,
        fileSize,
        publishId,
        lockToken: publishId,
      });
    });

    invalidateServerCatalogCache();

    return res.json({
      success: true,
      publishId: result.publishId,
      status: result.state,
      slug: result.slug,
      iframeUrl: result.iframeUrl,
      projectType: result.projectType,
      projectTypeLabel: result.projectTypeLabel,
      storageSynced: true,
    });
  } catch (err: any) {
    console.error('[ProcessStoragePackage] Falha ao processar pacote do Storage:', err);
    if (err instanceof PublishError) {
      return res.status(err.status).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    return res.status(500).json({
      success: false,
      error: 'Erro ao processar pacote do Firebase Storage.',
      code: 'STORAGE_PROCESS_ERROR',
      details: err?.message,
    });
  } finally {
    safeUnlink(tmpZipPath);
  }
});

// Get staged publication state
app.get('/api/games/publish/:publishId', verifyAdmin, (req, res) => {
  const { publishId } = req.params;
  if (!isValidPublishId(publishId)) {
    return res.status(400).json({ success: false, error: 'publishId inválido.', code: 'INVALID_PUBLISH_ID' });
  }
  const record = getPublicationRecord(baseBackupsDir, publishId);
  if (!record) {
    return res.status(404).json({ success: false, error: 'Publicação não encontrada.', code: 'PUBLICATION_NOT_FOUND' });
  }
  return res.json({ success: true, publication: record });
});

// Confirm publication after Firestore update succeeds (triggers controlled retention cleanup)
app.post('/api/games/publish/:publishId/confirm', verifyAdmin, async (req, res) => {
  const { publishId } = req.params;
  if (!isValidPublishId(publishId)) {
    return res.status(400).json({ success: false, error: 'publishId inválido.', code: 'INVALID_PUBLISH_ID' });
  }

  const firestoreDocId = typeof req.body?.firestoreDocId === 'string' ? req.body.firestoreDocId.trim() : undefined;
  try {
    const { record, prunedCount } = await confirmPublication({
      backupsDir: baseBackupsDir,
      publishId,
      firestoreDocId,
      retainCount: DEFAULT_RETAINED_BACKUPS,
      onDeleteRemoteBackup: async (remoteBackupPath) => {
        try {
          if (await isStorageBucketAvailable()) {
            await getActiveBucket().file(remoteBackupPath).delete({ ignoreNotFound: true });
          }
        } catch {
          // Ignore remote cleanup errors if bucket is unavailable
        }
      },
    });
    return res.json({
      success: true,
      publishId: record.publishId,
      status: record.state,
      prunedOldBackups: prunedCount,
      publication: record,
    });
  } catch (err: any) {
    if (err instanceof PublishError) {
      return res.status(err.status).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    console.error('Confirm publication error:', err);
    return res.status(500).json({
      success: false,
      error: 'Erro ao confirmar publicação.',
      code: 'CONFIRM_FAILED',
      details: err?.message,
    });
  }
});

// Rollback publication if Firestore/network fails after upload (or on explicit admin rollback)
app.post('/api/games/publish/:publishId/rollback', verifyAdmin, async (req, res) => {
  const { publishId } = req.params;
  if (!isValidPublishId(publishId)) {
    return res.status(400).json({ success: false, error: 'publishId inválido.', code: 'INVALID_PUBLISH_ID' });
  }

  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : undefined;
  try {
    const { record, restoredLocal, restoredRemote } = await rollbackPublication({
      backupsDir: baseBackupsDir,
      baseGamesDir,
      publishId,
      reason,
      onRestoreRemote: restoreRemoteStorageZip,
    });
    return res.json({
      success: true,
      publishId: record.publishId,
      status: record.state,
      restoredLocal,
      restoredRemote,
      publication: record,
    });
  } catch (err: any) {
    if (err instanceof PublishError) {
      return res.status(err.status).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    console.error('Rollback publication error:', err);
    return res.status(500).json({
      success: false,
      error: 'Erro ao reverter publicação.',
      code: 'ROLLBACK_FAILED',
      details: err?.message,
    });
  }
});

// List preserved backups for a game slug
app.get('/api/games/:slug/backups', verifyAdmin, async (req, res) => {
  const { slug } = req.params;
  if (!isValidSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Slug inválido.', code: 'INVALID_SLUG' });
  }
  const localRecords = listBackupsForSlug(baseBackupsDir, slug);
  let remoteBackups: string[] = [];
  try {
    if (await isStorageBucketAvailable()) {
      const [files] = await getActiveBucket().getFiles({ prefix: `games/.backups/${slug}/` });
      remoteBackups = files.map((f) => f.name).sort().reverse();
    }
  } catch {
    // Storage listing unavailable in local-only mode
  }
  return res.json({
    success: true,
    slug,
    backups: localRecords,
    remoteBackups,
  });
});

// Restore latest (or specific) previous version of a game
app.post('/api/games/:slug/restore', verifyAdmin, async (req, res) => {
  const { slug } = req.params;
  if (!isValidSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Slug inválido.', code: 'INVALID_SLUG' });
  }
  const publishId = typeof req.body?.publishId === 'string' ? req.body.publishId.trim() : undefined;

  try {
    const result = await restoreLatestGameBackup({
      backupsDir: baseBackupsDir,
      baseGamesDir,
      slug,
      publishId,
      onRestoreRemote: restoreRemoteStorageZip,
    });
    invalidateServerCatalogCache();
    return res.json({
      success: true,
      slug,
      restoredLocal: result.restoredLocal,
      restoredRemote: result.restoredRemote,
      publication: result.record,
    });
  } catch (err: any) {
    // Fallback to remote Firebase Storage backups if local container restarted
    if (err instanceof PublishError && err.code === 'BACKUP_NOT_FOUND' && !publishId) {
      try {
        if (await isStorageBucketAvailable()) {
          const activeBucket = getActiveBucket();
          const [files] = await activeBucket.getFiles({ prefix: `games/.backups/${slug}/` });
          const latestRemote = files
            .filter((f) => f.name.endsWith('.zip'))
            .sort((a, b) => b.name.localeCompare(a.name))[0];
          if (latestRemote) {
            const restoreOpId = `remote-restore-${Date.now()}`;
            await withSlugLock(slug, restoreOpId, async () => {
              await latestRemote.copy(activeBucket.file(`games/${slug}.zip`));
              const targetDir = path.join(baseGamesDir, slug);
              if (fs.existsSync(targetDir)) {
                fs.rmSync(targetDir, { recursive: true, force: true });
              }
              await ensureGameExtracted(slug);
            });
            return res.json({
              success: true,
              slug,
              restoredLocal: true,
              restoredRemote: true,
              restoredFromRemoteBackup: latestRemote.name,
            });
          }
        }
      } catch (remoteErr: any) {
        console.error(`[Restore] Falha ao restaurar backup remoto de ${slug}:`, remoteErr?.message || remoteErr);
      }
    }

    if (err instanceof PublishError) {
      return res.status(err.status).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    console.error('Restore game error:', err);
    return res.status(500).json({
      success: false,
      error: 'Erro ao restaurar versão anterior do jogo.',
      code: 'RESTORE_FAILED',
      details: err?.message,
    });
  }
});

// Delete published game files (local extracted folder, backups, and Firebase Storage ZIP/backups)
async function handleDeletePublishedGame(req: express.Request, res: express.Response) {
  const { slug } = req.params;
  if (!isValidSlug(slug)) {
    return res.status(400).json({ success: false, error: 'Slug inválido.', code: 'INVALID_SLUG' });
  }

  const opId = `del-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    const result = await withSlugLock(slug, opId, async () => {
      const localResult = await deletePublishedGameFiles({
        baseGamesDir,
        backupsDir: baseBackupsDir,
        slug,
      });

      let removedRemote = false;
      try {
        if (await isStorageBucketAvailable()) {
          const activeBucket = getActiveBucket();
          const mainFile = activeBucket.file(`games/${slug}.zip`);
          const [exists] = await mainFile.exists();
          if (exists) {
            await mainFile.delete({ ignoreNotFound: true });
            removedRemote = true;
          }
          const [backupFiles] = await activeBucket.getFiles({ prefix: `games/.backups/${slug}/` });
          for (const bf of backupFiles) {
            await bf.delete({ ignoreNotFound: true }).catch(() => {});
            removedRemote = true;
          }
        }
      } catch (storageErr: any) {
        console.warn(`[DeleteGame] Falha não bloqueante ao limpar Storage de "${slug}":`, storageErr?.message || storageErr);
      }

      return {
        ...localResult,
        removedRemote,
      };
    });

    invalidateServerCatalogCache();

    return res.json({
      success: true,
      slug,
      removedLocal: result.removedLocal,
      removedBackups: result.removedBackups,
      removedRemote: result.removedRemote,
    });
  } catch (err: any) {
    if (err instanceof PublishError) {
      return res.status(err.status).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }
    console.error('Delete game files error:', err);
    return res.status(500).json({
      success: false,
      error: 'Erro ao limpar arquivos do jogo publicado.',
      code: 'DELETE_GAME_FAILED',
      details: err?.message,
    });
  }
}

app.delete('/api/games/:slug', verifyAdmin, handleDeletePublishedGame);
app.post('/api/games/:slug/delete', verifyAdmin, handleDeletePublishedGame);

// Admin Verification API
app.post('/api/games/verify', verifyAdmin, upload.single('zip'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo ZIP enviado.', code: 'MISSING_FILE' });
  }

  try {
    const results = await inspectGameZip(req.file.path, req.file.size);
    return res.json(results);
  } catch (err: any) {
    if (err instanceof PublishError) {
      return res.status(err.status).json({
        error: err.message,
        code: err.code,
        details: err.details,
      });
    }

    console.error('ZIP verification error:', err);
    return res.status(500).json({
      error: 'Erro ao analisar o arquivo ZIP.',
      code: 'VERIFY_FAILED',
      details: err?.message,
    });
  } finally {
    safeUnlink(req.file?.path);
  }
});

// Unified image upload for game covers and banners
async function handleImageUpload(req: express.Request, res: express.Response) {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'Nenhum arquivo de imagem enviado.', code: 'MISSING_FILE' });
  }

  const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml', 'image/gif'];
  if (!allowedMimes.includes(req.file.mimetype)) {
    safeUnlink(req.file.path);
    return res.status(400).json({
      success: false,
      error: 'Formato de imagem inválido. Formatos aceitos: PNG, JPG, WebP e SVG.',
      code: 'INVALID_IMAGE_TYPE',
    });
  }

  const isBanner = req.query?.type === 'banner';
  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const slug = rawTitle ? sanitizeSlug(rawTitle) : (isBanner ? 'banner' : 'cover');
  const ext = path.extname(req.file.originalname) || (req.file.mimetype === 'image/png' ? '.png' : req.file.mimetype === 'image/webp' ? '.webp' : '.jpg');
  const filename = `${slug}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  try {
    const isAvailable = await isStorageBucketAvailable();
    if (isAvailable) {
      const activeBucket = getActiveBucket();
      const destination = isBanner ? `banners/${filename}` : `covers/${filename}`;

      await activeBucket.upload(req.file.path, {
        destination,
        metadata: {
          contentType: req.file.mimetype,
          cacheControl: 'public, max-age=31536000',
        },
      });

      const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${activeBucket.name}/o/${encodeURIComponent(destination)}?alt=media`;

      return res.json({
        success: true,
        imageUrl: downloadUrl,
        storage: 'firebase',
        bucket: activeBucket.name,
        path: destination,
        message: 'Imagem enviada com sucesso para o Firebase Storage!',
      });
    }

    // Local fallback: save into public/assets/covers or public/assets/banners
    const targetDir = isBanner ? localBannersDir : localCoversDir;
    const targetPath = path.join(targetDir, filename);
    fs.copyFileSync(req.file.path, targetPath);

    const publicUrl = isBanner ? `/assets/banners/${filename}` : `/assets/covers/${filename}`;

    return res.json({
      success: true,
      imageUrl: publicUrl,
      storage: 'local',
      storageWarning: `O bucket do Firebase Storage (${storageState.resolvedBucket}) ainda não foi criado no Console do Firebase. A imagem foi salva localmente e já está funcionando no catálogo!`,
      message: 'Capa/imagem salva localmente com sucesso!',
    });
  } catch (err: any) {
    console.error('[UploadImage] Falha ao processar upload de imagem:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'Erro interno ao salvar imagem.',
      details: err?.message,
    });
  } finally {
    safeUnlink(req.file.path);
  }
}

app.post('/api/upload/image', verifyAdmin, upload.single('image'), handleImageUpload);
app.post('/api/games/upload-cover', verifyAdmin, upload.single('image'), handleImageUpload);

// Storage configuration & diagnostic status (Admin-only)
app.get('/api/storage/status', verifyAdmin, async (req, res) => {
  const force = req.query.check === 'true';
  const available = await isStorageBucketAvailable(force);

  return res.json({
    ok: true,
    projectId: firebaseConfig.projectId,
    configuredBucket: firebaseConfig.storageBucket,
    resolvedBucket: storageState.resolvedBucket,
    available,
    candidatesTested: storageState.candidatesTested,
    lastCheckedAt: storageState.lastCheckedAt ? new Date(storageState.lastCheckedAt).toISOString() : null,
    lastError: storageState.lastError,
    consoleUrl: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/storage`,
    instructions: available
      ? 'Firebase Storage ativo e conectado.'
      : 'O bucket do Firebase Storage não existe no projeto Google Cloud/Firebase. Acesse o console e clique em "Começar" (Get Started) para criá-lo.',
  });
});

// Redirect /games/:slug -> /games/:slug/ so relative assets resolve properly
app.get('/games/:slug', (req, res) => {
  const { slug } = req.params;
  if (!isValidSlug(slug)) {
    return res.status(400).send('Identificador de jogo inválido.');
  }
  return res.redirect(302, `/games/${slug}/`);
});

// Serve Games with auto-hydration & path-traversal protection (Persistence Pillar 5)
app.get('/games/:slug/*', async (req, res) => {
  const { slug } = req.params;
  if (!isValidSlug(slug)) {
    return res.status(400).send('Identificador de jogo inválido.');
  }

  const rawFilePath = (req.params as Record<string, string>)[0] || 'index.html';

  try {
    const success = await ensureGameExtracted(slug);
    if (!success) {
      return res.status(404).send('Jogo não encontrado ou falha na sincronização.');
    }

    const gameRoot = path.resolve(baseGamesDir, slug);
    let resolvedPath = path.resolve(gameRoot, rawFilePath);

    if (resolvedPath !== gameRoot && !resolvedPath.startsWith(gameRoot + path.sep)) {
      return res.status(403).send('Acesso negado.');
    }

    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isDirectory()) {
      resolvedPath = path.join(resolvedPath, 'index.html');
    }

    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.sendFile(resolvedPath);
    }

    return res.status(404).send('Arquivo do jogo não encontrado.');
  } catch (err) {
    console.error('Serve game error:', err);
    return res.status(500).send('Erro interno ao servir o jogo.');
  }
});

// Express JSON error handler (catches Multer & unexpected middleware errors without emitting HTML)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: `O arquivo ZIP excede o limite máximo permitido de ${Math.round(MAX_ZIP_SIZE_BYTES / 1024 / 1024)} MB.`,
        code: 'LIMIT_FILE_SIZE',
      });
    }
    return res.status(400).json({
      success: false,
      error: `Erro no upload do arquivo: ${err.message}`,
      code: err.code || 'MULTER_ERROR',
    });
  }

  if (req.originalUrl.startsWith('/api')) {
    return res.status(err?.status || 500).json({
      success: false,
      error: err?.message || 'Erro interno no servidor.',
      code: err?.code || 'INTERNAL_SERVER_ERROR',
    });
  }

  return next(err);
});

// Dedicated legal routes serving static HTML directly (Google Play & crawler friendly)
const serveStaticLegalHtml = (filenames: string[]) => {
  return (_req: express.Request, res: express.Response, next: express.NextFunction) => {
    const bases = isProd
      ? [frontendDistDir, path.join(projectRoot, 'public')]
      : [path.join(projectRoot, 'public'), frontendDistDir];

    for (const base of bases) {
      for (const filename of filenames) {
        const filePath = path.join(base, filename);
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.sendFile(filePath);
        }
      }
    }
    return next();
  };
};

app.get(
  [
    '/subsurf/politica-de-privacidade',
    '/sub-surf/politica-privacidade',
    '/politica-privacidade-sub-surf',
    '/politica-privacidade-sub-surf.html',
    '/privacy-policy',
    '/privacy-policy.html',
  ],
  serveStaticLegalHtml(['privacy-policy.html', 'politica-privacidade-sub-surf.html'])
);

app.get(
  [
    '/excluir-conta',
    '/excluir-conta.html',
    '/subsurf/excluir-conta',
    '/sub-surf/excluir-conta',
    '/delete-account',
    '/delete-account.html',
  ],
  serveStaticLegalHtml(['delete-account.html'])
);

// Initialize Vite or Static Server
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    // Ensure any unmatched /api/* route ALWAYS returns JSON instead of Vite SPA HTML,
    // while letting /api/gstatic-models/* reach Vite's model proxy.
    app.all('/api/*', (req, res, next) => {
      if (req.path.startsWith('/api/gstatic-models/')) {
        return next();
      }
      return res.status(404).json({
        error: `Endpoint não encontrado: ${req.method} ${req.originalUrl}`,
        code: 'API_NOT_FOUND',
      });
    });

    app.use(vite.middlewares);

    // Serve index.html for all non-API routes in dev with per-route SEO/OG injection
    app.get('*', async (req, res, next) => {
      if (req.url.startsWith('/api') || req.url.startsWith('/games')) {
        return next();
      }
      try {
        const template = fs.readFileSync(path.resolve(projectRoot, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const { games, catalogLoaded } = await getServerCatalogGamesForSeo();
        const seo = resolveServerRouteSeo(req.path, games, catalogLoaded);
        const html = injectSeoIntoHtml(transformed, seo);
        if (seo.status === 404) {
          res.setHeader('X-Robots-Tag', 'noindex, follow');
        }
        res.status(seo.status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    // Optimized caching for hashed assets and banners (Core Web Vitals)
    app.use(
      '/assets',
      express.static(path.join(frontendDistDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      '/banners',
      express.static(path.join(frontendDistDir, 'banners'), {
        maxAge: '1d',
      })
    );

    // Explicitly serve ONLY the frontend dist/ directory (never server-dist/),
    // with index: false so "/" also receives dynamic per-route SEO metadata
    app.use(express.static(frontendDistDir, { index: false }));

    // Allowlisted Desk Racer 3D GLB model fallback proxy for production builds
    const ALLOWED_DESK_RACER_GLBS = new Set([
      'desk_props.glb',
      'kart_1to87.glb',
      'room_environment.glb',
      'track_coaster.glb',
    ]);

    const handleGlbProxy = async (req: express.Request, res: express.Response) => {
      const filename = req.params.filename;
      if (!filename || !ALLOWED_DESK_RACER_GLBS.has(filename)) {
        return res.status(404).json({ error: 'Modelo 3D não encontrado.', code: 'MODEL_NOT_FOUND' });
      }
      try {
        const upstreamUrl = `https://www.gstatic.com/aistudio/starter-apps/desk-racer/models/${filename}`;
        const upstreamRes = await fetch(upstreamUrl);
        if (!upstreamRes.ok) {
          return res.status(upstreamRes.status).end();
        }
        const arrayBuf = await upstreamRes.arrayBuffer();
        res.setHeader('Content-Type', 'model/gltf-binary');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.status(200).send(Buffer.from(arrayBuf));
      } catch (err: any) {
        console.error(`[GLB Proxy] Erro ao buscar ${filename}:`, err?.message || err);
        return res.status(502).json({ error: 'Falha ao carregar modelo 3D.', code: 'MODEL_PROXY_ERROR' });
      }
    };

    app.get('/api/gstatic-models/:filename', handleGlbProxy);
    app.get('/deskracer/assets/models/:filename', handleGlbProxy);
    app.get('/assets/models/:filename', handleGlbProxy);

    // Ensure any unmatched /api/* route ALWAYS returns JSON instead of HTML
    app.all('/api/*', (req, res) => {
      return res.status(404).json({
        error: `Endpoint não encontrado: ${req.method} ${req.originalUrl}`,
        code: 'API_NOT_FOUND',
      });
    });

    const prodIndexPath = path.join(frontendDistDir, 'index.html');
    const cachedProdIndexHtml = fs.existsSync(prodIndexPath)
      ? fs.readFileSync(prodIndexPath, 'utf-8')
      : null;

    app.get('*', async (req, res) => {
      if (req.url.startsWith('/api') || req.url.startsWith('/games')) {
        return res.status(404).json({ error: 'Not found' });
      }
      try {
        const template =
          cachedProdIndexHtml || fs.readFileSync(prodIndexPath, 'utf-8');
        const { games, catalogLoaded } = await getServerCatalogGamesForSeo();
        const seo = resolveServerRouteSeo(req.path, games, catalogLoaded);
        const html = injectSeoIntoHtml(template, seo);
        if (seo.status === 404) {
          res.setHeader('X-Robots-Tag', 'noindex, follow');
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        return res.status(seo.status).send(html);
      } catch {
        return res.sendFile(prodIndexPath);
      }
    });
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
  server.timeout = 30 * 60 * 1000; // 30 minutes timeout for 500MB/1GB uploads
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 30 * 60 * 1000;
}

startServer();
