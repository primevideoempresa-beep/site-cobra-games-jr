/**
 * Persistent Catalog Cache Service (Memory + IndexedDB + localStorage fallback)
 * Reduces Firestore reads by storing catalog & banner payloads locally with configurable TTL
 * and instant cross-tab invalidation/synchronization.
 */

export type CacheSource = 'firestore' | 'server' | 'admin_sync' | 'cache';

export interface CacheEntry<T> {
  key: string;
  data: T;
  updatedAt: number;
  expiresAt: number;
  version: number;
  source: CacheSource;
}

export interface CatalogSyncEvent {
  scope: 'games' | 'banners' | 'all';
  action: 'updated' | 'invalidated';
  timestamp: number;
}

const DB_NAME = 'cobra_games_jr_catalog_db';
const DB_VERSION = 1;
const STORE_NAME = 'catalog_cache';
const LS_PREFIX = 'cg_idb_fallback_';
const SYNC_CHANNEL_NAME = 'cg_catalog_sync_v1';
const SYNC_STORAGE_KEY = 'cg_catalog_sync_signal';

const MIN_TTL_MS = 30 * 1000; // 30 seconds
const MAX_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

function resolveConfiguredTtlMs(): number {
  try {
    const raw = (import.meta as any)?.env?.VITE_CATALOG_CACHE_TTL_MS;
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= MIN_TTL_MS && parsed <= MAX_TTL_MS) {
        return parsed;
      }
    }
  } catch {
    // Ignore env read failure
  }
  return DEFAULT_TTL_MS;
}

let configuredTtlMs = resolveConfiguredTtlMs();

const memoryCache = new Map<string, CacheEntry<any>>();
const syncListeners = new Set<(event: CatalogSyncEvent) => void>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
let broadcastChannel: BroadcastChannel | null = null;
let syncInitialized = false;

function getIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        resolve(null);
      };
      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function readFromLocalStorage<T>(key: string): CacheEntry<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (parsed && typeof parsed === 'object' && 'data' in parsed && 'expiresAt' in parsed) {
      return parsed;
    }
  } catch {
    // Ignore localStorage parsing or quota issues
  }
  return null;
}

function writeToLocalStorage<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(entry);
    // Keep localStorage fallback under ~1.5MB to avoid exceeding browser quotas
    if (serialized.length <= 1_500_000) {
      window.localStorage.setItem(`${LS_PREFIX}${key}`, serialized);
    }
  } catch {
    // Ignore localStorage quota/security errors
  }
}

function removeFromLocalStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${LS_PREFIX}${key}`);
  } catch {
    // Ignore
  }
}

function notifyListeners(event: CatalogSyncEvent) {
  syncListeners.forEach((cb) => {
    try {
      cb(event);
    } catch {
      // Isolate listener errors
    }
  });
}

function ensureSyncInitialized() {
  if (syncInitialized || typeof window === 'undefined') return;
  syncInitialized = true;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      broadcastChannel.onmessage = (msg: MessageEvent<CatalogSyncEvent>) => {
        const evt = msg.data;
        if (!evt || !evt.scope) return;
        // Clear in-memory cache so other tabs re-read updated IndexedDB entry
        if (evt.scope === 'games' || evt.scope === 'all') {
          memoryCache.delete('games_catalog_v1');
        }
        if (evt.scope === 'banners' || evt.scope === 'all') {
          memoryCache.delete('banners_catalog_v1');
        }
        if (evt.scope === 'all') {
          memoryCache.clear();
        }
        notifyListeners(evt);
      };
    }
  } catch {
    broadcastChannel = null;
  }

  try {
    window.addEventListener('storage', (e) => {
      if (e.key !== SYNC_STORAGE_KEY || !e.newValue) return;
      try {
        const evt = JSON.parse(e.newValue) as CatalogSyncEvent;
        if (!evt || !evt.scope) return;
        if (evt.scope === 'games' || evt.scope === 'all') {
          memoryCache.delete('games_catalog_v1');
        }
        if (evt.scope === 'banners' || evt.scope === 'all') {
          memoryCache.delete('banners_catalog_v1');
        }
        if (evt.scope === 'all') {
          memoryCache.clear();
        }
        notifyListeners(evt);
      } catch {
        // Ignore malformed signal
      }
    });
  } catch {
    // Ignore storage listener errors
  }
}

export const CatalogCache = {
  getTtlMs(): number {
    return configuredTtlMs;
  },

  setTtlMs(ms: number): void {
    if (Number.isFinite(ms)) {
      configuredTtlMs = Math.min(MAX_TTL_MS, Math.max(MIN_TTL_MS, Math.trunc(ms)));
    }
  },

  isExpired(entry: Pick<CacheEntry<unknown>, 'expiresAt'> | null | undefined): boolean {
    if (!entry) return true;
    return Date.now() > entry.expiresAt;
  },

  async getEntry<T>(key: string): Promise<CacheEntry<T> | null> {
    ensureSyncInitialized();

    const memHit = memoryCache.get(key) as CacheEntry<T> | undefined;
    if (memHit) {
      return memHit;
    }

    const db = await getIndexedDB();
    if (db) {
      try {
        const idbEntry = await new Promise<CacheEntry<T> | null>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(key);
          req.onsuccess = () => resolve((req.result as CacheEntry<T>) || null);
          req.onerror = () => resolve(null);
        });
        if (idbEntry) {
          memoryCache.set(key, idbEntry);
          return idbEntry;
        }
      } catch {
        // Fallback to localStorage below
      }
    }

    const lsEntry = readFromLocalStorage<T>(key);
    if (lsEntry) {
      memoryCache.set(key, lsEntry);
      return lsEntry;
    }

    return null;
  },

  async setEntry<T>(
    key: string,
    data: T,
    source: CacheSource = 'firestore',
    ttlMs: number = configuredTtlMs
  ): Promise<CacheEntry<T>> {
    ensureSyncInitialized();

    const now = Date.now();
    const existing = memoryCache.get(key);
    const entry: CacheEntry<T> = {
      key,
      data,
      updatedAt: now,
      expiresAt: now + ttlMs,
      version: (existing?.version || 0) + 1,
      source,
    };

    memoryCache.set(key, entry);
    writeToLocalStorage(key, entry);

    const db = await getIndexedDB();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.put(entry);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      } catch {
        // Memory & localStorage still hold the entry
      }
    }

    return entry;
  },

  async invalidateEntry(key: string): Promise<void> {
    memoryCache.delete(key);
    removeFromLocalStorage(key);

    const db = await getIndexedDB();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      } catch {
        // Ignore
      }
    }
  },

  async invalidateByPrefix(prefix: string): Promise<void> {
    for (const key of Array.from(memoryCache.keys())) {
      if (key.startsWith(prefix)) {
        memoryCache.delete(key);
      }
    }
    if (typeof window !== 'undefined') {
      try {
        const fullPrefix = `${LS_PREFIX}${prefix}`;
        for (let i = window.localStorage.length - 1; i >= 0; i--) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(fullPrefix)) {
            window.localStorage.removeItem(k);
          }
        }
      } catch {
        // Ignore
      }
    }
    const db = await getIndexedDB();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.openCursor();
          req.onsuccess = () => {
            const cursor = req.result;
            if (!cursor) return;
            if (typeof cursor.key === 'string' && cursor.key.startsWith(prefix)) {
              cursor.delete();
            }
            cursor.continue();
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      } catch {
        // Ignore
      }
    }
  },

  async clearAll(): Promise<void> {
    memoryCache.clear();
    if (typeof window !== 'undefined') {
      try {
        for (let i = window.localStorage.length - 1; i >= 0; i--) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(LS_PREFIX)) {
            window.localStorage.removeItem(k);
          }
        }
      } catch {
        // Ignore
      }
    }
    const db = await getIndexedDB();
    if (db) {
      try {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        });
      } catch {
        // Ignore
      }
    }
  },

  emitSync(scope: CatalogSyncEvent['scope'], action: CatalogSyncEvent['action']): void {
    ensureSyncInitialized();
    const evt: CatalogSyncEvent = {
      scope,
      action,
      timestamp: Date.now(),
    };

    notifyListeners(evt);

    try {
      broadcastChannel?.postMessage(evt);
    } catch {
      // Ignore BroadcastChannel failures
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(evt));
      } catch {
        // Ignore storage errors
      }
    }
  },

  subscribe(listener: (event: CatalogSyncEvent) => void): () => void {
    ensureSyncInitialized();
    syncListeners.add(listener);
    return () => {
      syncListeners.delete(listener);
    };
  },
};
