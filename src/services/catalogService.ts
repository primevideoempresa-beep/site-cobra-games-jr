import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  isFirestoreQuotaError,
  isFirestoreUnavailableError,
} from '../lib/firestoreError';
import {
  buildPublisherApiUrl,
  isSameOriginStaticFallbackLikely,
} from '../lib/publisherApi';
import { otherGames, type GameDisplayMode } from '../data';
import { getGameSlug, slugifyText } from '../lib/seo';
import { CatalogCache, type CatalogSyncEvent } from './catalogCache';

export const GAMES_CATALOG_CACHE_KEY = 'games_catalog_v1';
export const BANNERS_CATALOG_CACHE_KEY = 'banners_catalog_v1';
export const GAME_ITEM_CACHE_PREFIX = 'game_item_v1_';
export const DEFAULT_GAMES_PAGE_SIZE = 24;

export interface PublicGameItem {
  id: string;
  title: string;
  stats: string;
  description?: string;
  category: string;
  image?: string;
  icon?: string;
  bannerUrl?: string;
  gameFileUrl?: string;
  isFeatured?: boolean;
  isUnderMaintenance?: boolean;
  maintenanceMessage?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  iframeUrl?: string;
  displayMode?: GameDisplayMode;
  version?: string;
  order?: number;
  active?: boolean;
}

export interface PublicBannerItem {
  id: string;
  badge: string;
  badgeColor: string;
  badgeIcon: 'sparkles' | 'flame' | 'grid';
  title: string;
  highlight: string;
  description: string;
  imageUrl: string;
  targetId: string;
  ctaText: string;
  category: string;
  active?: boolean;
  order?: number;
}

interface GamesCatalogPayload {
  items: PublicGameItem[];
  hasMore: boolean;
  lastCursorId: string | null;
}

export interface CatalogLoadResult<T> {
  items: T[];
  fromCache: boolean;
  stale: boolean;
  hasMore: boolean;
  quotaExceeded: boolean;
  offline: boolean;
  errorMessage: string | null;
  source: 'memory' | 'indexeddb' | 'firestore' | 'server' | 'fallback' | 'none';
  updatedAt?: number;
}

export interface SingleGameLoadResult {
  game: PublicGameItem | null;
  fromCache: boolean;
  stale: boolean;
  quotaExceeded: boolean;
  offline: boolean;
  errorMessage: string | null;
}

const inFlightGamesRequests = new Map<string, Promise<CatalogLoadResult<PublicGameItem>>>();
const inFlightBannersRequests = new Map<string, Promise<CatalogLoadResult<PublicBannerItem>>>();
const inFlightSingleGameRequests = new Map<string, Promise<SingleGameLoadResult>>();
let serverPublicCatalogDisabled = false;

function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function normalizePublicGame(id: string, raw: Record<string, any> | null | undefined): PublicGameItem {
  const data = raw || {};
  const title = String(data.title || 'Jogo sem título');
  const rawIframe = typeof data.iframeUrl === 'string' ? data.iframeUrl : '';
  const fallbackIframe =
    rawIframe ||
    (title.toLowerCase().includes('cobra') || id === 'cobra-pro-max'
      ? '/cobra-pro-max.html'
      : '');

  return {
    id,
    title,
    stats: String(data.stats || ''),
    description: typeof data.description === 'string' ? data.description : undefined,
    category: String(data.category || 'Geral'),
    image: typeof data.image === 'string' ? data.image : undefined,
    icon: typeof data.icon === 'string' ? data.icon : undefined,
    bannerUrl: typeof data.bannerUrl === 'string' ? data.bannerUrl : undefined,
    gameFileUrl: typeof data.gameFileUrl === 'string' ? data.gameFileUrl : undefined,
    isFeatured: Boolean(data.isFeatured),
    isUnderMaintenance: Boolean(data.isUnderMaintenance),
    maintenanceMessage:
      typeof data.maintenanceMessage === 'string' ? data.maintenanceMessage : undefined,
    playStoreUrl: typeof data.playStoreUrl === 'string' ? data.playStoreUrl : undefined,
    appStoreUrl: typeof data.appStoreUrl === 'string' ? data.appStoreUrl : undefined,
    iframeUrl: fallbackIframe,
    displayMode: data.displayMode as GameDisplayMode | undefined,
    version: typeof data.version === 'string' ? data.version : undefined,
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : undefined,
    active: data.active !== false,
  };
}

export function sortPublicGames(list: PublicGameItem[]): PublicGameItem[] {
  return [...list].sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : 999;
    const orderB = typeof b.order === 'number' ? b.order : 999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.title || '').localeCompare(String(b.title || ''));
  });
}

export function normalizePublicBanner(id: string, raw: Record<string, any> | null | undefined): PublicBannerItem {
  const data = raw || {};
  const badgeIcon =
    data.badgeIcon === 'flame' || data.badgeIcon === 'grid' || data.badgeIcon === 'sparkles'
      ? data.badgeIcon
      : 'sparkles';

  return {
    id,
    badge: String(data.badge || ''),
    badgeColor: String(data.badgeColor || 'blue'),
    badgeIcon,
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

export function sortPublicBanners(list: PublicBannerItem[]): PublicBannerItem[] {
  return [...list].sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : 999;
    const orderB = typeof b.order === 'number' ? b.order : 999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.title || '').localeCompare(String(b.title || ''));
  });
}

function mergeGamesById(existing: PublicGameItem[], incoming: PublicGameItem[]): PublicGameItem[] {
  const map = new Map<string, PublicGameItem>();
  for (const g of existing) {
    if (g?.id) map.set(g.id, g);
  }
  for (const g of incoming) {
    if (g?.id) map.set(g.id, g);
  }
  return sortPublicGames(Array.from(map.values()).filter((g) => g.active !== false));
}

async function tryFetchSharedServerCatalog(): Promise<{
  available: boolean;
  games?: PublicGameItem[];
  banners?: PublicBannerItem[];
  hasMore?: boolean;
  lastCursorId?: string | null;
  stale?: boolean;
} | null> {
  if (serverPublicCatalogDisabled || isSameOriginStaticFallbackLikely() || isNavigatorOffline()) {
    return null;
  }

  try {
    const url = buildPublisherApiUrl('/api/public/catalog');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 3500) : null;

    const resp = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (timeoutId) clearTimeout(timeoutId);

    if (!resp.ok) {
      if (resp.status === 404) {
        serverPublicCatalogDisabled = true;
      }
      return null;
    }

    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      serverPublicCatalogDisabled = true;
      return null;
    }

    const payload = await resp.json();
    if (!payload || payload.available !== true) {
      if (payload?.available === false && payload?.reason === 'no_admin_credentials') {
        serverPublicCatalogDisabled = true;
      }
      return null;
    }

    const games = Array.isArray(payload.games)
      ? sortPublicGames(
          payload.games
            .map((g: any) => normalizePublicGame(String(g.id), g))
            .filter((g: PublicGameItem) => g.active !== false)
        )
      : undefined;

    const banners = Array.isArray(payload.banners)
      ? sortPublicBanners(
          payload.banners
            .map((b: any) => normalizePublicBanner(String(b.id), b))
            .filter((b: PublicBannerItem) => b.active !== false)
        )
      : undefined;

    return {
      available: true,
      games,
      banners,
      hasMore: Boolean(payload.hasMore),
      lastCursorId: typeof payload.lastCursorId === 'string' ? payload.lastCursorId : null,
      stale: Boolean(payload.stale),
    };
  } catch {
    return null;
  }
}

async function fetchGamesPageFromFirestore(
  afterCursorId?: string | null,
  pageSize: number = DEFAULT_GAMES_PAGE_SIZE
): Promise<GamesCatalogPayload> {
  const gamesRef = collection(db, 'games');
  const q = afterCursorId
    ? query(gamesRef, orderBy(documentId()), startAfter(afterCursorId), limit(pageSize + 1))
    : query(gamesRef, orderBy(documentId()), limit(pageSize + 1));

  const snap = await getDocs(q);
  const hasMore = snap.docs.length > pageSize;
  const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
  const lastCursorId = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1].id : null;

  const items = sortPublicGames(
    pageDocs
      .map((docSnap) => normalizePublicGame(docSnap.id, docSnap.data()))
      .filter((g) => g.active !== false)
  );

  return {
    items,
    hasMore,
    lastCursorId,
  };
}

export const CatalogService = {
  /**
   * Loads the public games catalog using:
   * 1. Fresh local cache (Memory -> IndexedDB -> localStorage) [0 Firestore reads]
   * 2. Shared server cache (/api/public/catalog) when available [0 client Firestore reads]
   * 3. Paginated Firestore getDocs(limit(24 + 1)) with single-flight deduplication
   * 4. Stale cache fallback on quota exceeded or offline (never wipes cache or shows blank screen)
   */
  async getGamesCatalog(options?: {
    forceRefresh?: boolean;
    pageSize?: number;
  }): Promise<CatalogLoadResult<PublicGameItem>> {
    const forceRefresh = Boolean(options?.forceRefresh);
    const pageSize = options?.pageSize ?? DEFAULT_GAMES_PAGE_SIZE;
    const flightKey = forceRefresh ? `force:${pageSize}` : `default:${pageSize}`;

    const existingFlight = inFlightGamesRequests.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = (async (): Promise<CatalogLoadResult<PublicGameItem>> => {
      const cached = await CatalogCache.getEntry<GamesCatalogPayload>(GAMES_CATALOG_CACHE_KEY);

      if (!forceRefresh && cached && !CatalogCache.isExpired(cached)) {
        return {
          items: cached.data.items,
          fromCache: true,
          stale: false,
          hasMore: Boolean(cached.data.hasMore),
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: cached.source === 'server' ? 'server' : 'indexeddb',
          updatedAt: cached.updatedAt,
        };
      }

      if (isNavigatorOffline()) {
        if (cached && cached.data.items.length > 0) {
          return {
            items: cached.data.items,
            fromCache: true,
            stale: true,
            hasMore: Boolean(cached.data.hasMore),
            quotaExceeded: false,
            offline: true,
            errorMessage: null,
            source: 'indexeddb',
            updatedAt: cached.updatedAt,
          };
        }

        return {
          items: [],
          fromCache: false,
          stale: false,
          hasMore: false,
          quotaExceeded: false,
          offline: true,
          errorMessage:
            'Você está sem conexão com a internet e ainda não há jogos salvos em cache neste dispositivo.',
          source: 'none',
        };
      }

      // Try shared server cache first (reduces N visitor reads to 1 server read per TTL)
      const serverData = await tryFetchSharedServerCatalog();
      if (serverData?.available && Array.isArray(serverData.games)) {
        const payload: GamesCatalogPayload = {
          items: serverData.games,
          hasMore: Boolean(serverData.hasMore),
          lastCursorId: serverData.lastCursorId || null,
        };
        const saved = await CatalogCache.setEntry(GAMES_CATALOG_CACHE_KEY, payload, 'server');
        if (Array.isArray(serverData.banners)) {
          await CatalogCache.setEntry(BANNERS_CATALOG_CACHE_KEY, serverData.banners, 'server');
        }
        return {
          items: payload.items,
          fromCache: false,
          stale: Boolean(serverData.stale),
          hasMore: Boolean(payload.hasMore),
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: 'server',
          updatedAt: saved.updatedAt,
        };
      }

      try {
        const pagePayload = await fetchGamesPageFromFirestore(null, pageSize);
        const saved = await CatalogCache.setEntry(
          GAMES_CATALOG_CACHE_KEY,
          pagePayload,
          'firestore'
        );

        const finalItems =
          pagePayload.items.length > 0
            ? pagePayload.items
            : otherGames.map((g) => normalizePublicGame(g.id, g));

        return {
          items: finalItems,
          fromCache: false,
          stale: false,
          hasMore: pagePayload.hasMore,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: pagePayload.items.length > 0 ? 'firestore' : 'fallback',
          updatedAt: saved.updatedAt,
        };
      } catch (err) {
        const quotaExceeded = isFirestoreQuotaError(err);
        const offline = isFirestoreUnavailableError(err) || isNavigatorOffline();
        console.warn(
          '[CatalogService] Falha controlada ao consultar catálogo no Firestore:',
          quotaExceeded ? 'quota-exceeded' : offline ? 'offline-or-unavailable' : 'query-error'
        );

        if (cached && cached.data.items.length > 0) {
          return {
            items: cached.data.items,
            fromCache: true,
            stale: true,
            hasMore: Boolean(cached.data.hasMore),
            quotaExceeded,
            offline,
            errorMessage: null,
            source: 'indexeddb',
            updatedAt: cached.updatedAt,
          };
        }

        // Fallback resiliente para os jogos oficiais embutidos (evita tela em branco para o avaliador do AdSense)
        const fallbackGames = otherGames.map((g) => normalizePublicGame(g.id, g));
        return {
          items: fallbackGames,
          fromCache: true,
          stale: true,
          hasMore: false,
          quotaExceeded,
          offline,
          errorMessage: null,
          source: 'fallback',
        };
      }
    })();

    inFlightGamesRequests.set(flightKey, promise);
    try {
      return await promise;
    } finally {
      inFlightGamesRequests.delete(flightKey);
    }
  },

  /**
   * Loads the next cursor page of games when the catalog exceeds DEFAULT_GAMES_PAGE_SIZE.
   */
  async loadMoreGames(pageSize: number = DEFAULT_GAMES_PAGE_SIZE): Promise<CatalogLoadResult<PublicGameItem>> {
    const cached = await CatalogCache.getEntry<GamesCatalogPayload>(GAMES_CATALOG_CACHE_KEY);
    if (!cached || !cached.data.hasMore || !cached.data.lastCursorId) {
      return {
        items: cached?.data.items || [],
        fromCache: true,
        stale: false,
        hasMore: false,
        quotaExceeded: false,
        offline: isNavigatorOffline(),
        errorMessage: null,
        source: cached ? 'indexeddb' : 'none',
        updatedAt: cached?.updatedAt,
      };
    }

    const flightKey = `more:${cached.data.lastCursorId}:${pageSize}`;
    const existingFlight = inFlightGamesRequests.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = (async (): Promise<CatalogLoadResult<PublicGameItem>> => {
      try {
        const nextPage = await fetchGamesPageFromFirestore(cached.data.lastCursorId, pageSize);
        const mergedItems = mergeGamesById(cached.data.items, nextPage.items);
        const updatedPayload: GamesCatalogPayload = {
          items: mergedItems,
          hasMore: nextPage.hasMore,
          lastCursorId: nextPage.lastCursorId,
        };
        const saved = await CatalogCache.setEntry(
          GAMES_CATALOG_CACHE_KEY,
          updatedPayload,
          'firestore'
        );

        return {
          items: mergedItems,
          fromCache: false,
          stale: false,
          hasMore: nextPage.hasMore,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: 'firestore',
          updatedAt: saved.updatedAt,
        };
      } catch (err) {
        const quotaExceeded = isFirestoreQuotaError(err);
        const offline = isFirestoreUnavailableError(err) || isNavigatorOffline();
        return {
          items: cached.data.items,
          fromCache: true,
          stale: true,
          hasMore: cached.data.hasMore,
          quotaExceeded,
          offline,
          errorMessage: quotaExceeded
            ? 'Limite diário de leituras atingido ao carregar mais jogos.'
            : 'Não foi possível carregar mais jogos no momento.',
          source: 'indexeddb',
          updatedAt: cached.updatedAt,
        };
      }
    })();

    inFlightGamesRequests.set(flightKey, promise);
    try {
      return await promise;
    } finally {
      inFlightGamesRequests.delete(flightKey);
    }
  },

  /**
   * Resolves a single game for GamePlayerPage:
   * 1. Checks in-memory / IndexedDB full catalog cache first (0 Firestore reads!)
   * 2. Checks single-item cache
   * 3. Fetches single doc via getDoc only if missing from cache
   * 4. Falls back to stale cache or built-in static game entry on quota/offline
   */
  async getGameById(gameId: string): Promise<SingleGameLoadResult> {
    if (!gameId) {
      return {
        game: null,
        fromCache: false,
        stale: false,
        quotaExceeded: false,
        offline: isNavigatorOffline(),
        errorMessage: 'Jogo inválido.',
      };
    }

    const existingFlight = inFlightSingleGameRequests.get(gameId);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = (async (): Promise<SingleGameLoadResult> => {
      // 1. Check catalog cache first
      const catalogEntry = await CatalogCache.getEntry<GamesCatalogPayload>(GAMES_CATALOG_CACHE_KEY);
      if (catalogEntry) {
        const match = catalogEntry.data.items.find((g) => g.id === gameId);
        if (match) {
          const isStale = CatalogCache.isExpired(catalogEntry);
          if (!isStale || isNavigatorOffline()) {
            return {
              game: match,
              fromCache: true,
              stale: isStale,
              quotaExceeded: false,
              offline: isNavigatorOffline(),
              errorMessage: null,
            };
          }
        }
      }

      // 2. Check single-game cache
      const itemCacheKey = `${GAME_ITEM_CACHE_PREFIX}${gameId}`;
      const singleEntry = await CatalogCache.getEntry<PublicGameItem>(itemCacheKey);
      if (singleEntry && (!CatalogCache.isExpired(singleEntry) || isNavigatorOffline())) {
        return {
          game: singleEntry.data,
          fromCache: true,
          stale: CatalogCache.isExpired(singleEntry),
          quotaExceeded: false,
          offline: isNavigatorOffline(),
          errorMessage: null,
        };
      }

      if (isNavigatorOffline()) {
        const staleMatch = catalogEntry?.data.items.find((g) => g.id === gameId) || singleEntry?.data || null;
        if (staleMatch) {
          return {
            game: staleMatch,
            fromCache: true,
            stale: true,
            quotaExceeded: false,
            offline: true,
            errorMessage: null,
          };
        }
        const staticMatch = otherGames.find((g) => g.id === gameId);
        if (staticMatch) {
          return {
            game: normalizePublicGame(staticMatch.id, staticMatch),
            fromCache: true,
            stale: true,
            quotaExceeded: false,
            offline: true,
            errorMessage: null,
          };
        }
        return {
          game: null,
          fromCache: false,
          stale: false,
          quotaExceeded: false,
          offline: true,
          errorMessage: 'Você está sem conexão com a internet e este jogo não está em cache.',
        };
      }

      // 3. Query single document from Firestore
      try {
        const snap = await getDoc(doc(db, 'games', gameId));
        if (snap.exists()) {
          const normalized = normalizePublicGame(snap.id, snap.data());
          if (normalized.active === false) {
            return {
              game: null,
              fromCache: false,
              stale: false,
              quotaExceeded: false,
              offline: false,
              errorMessage: null,
            };
          }
          await CatalogCache.setEntry(itemCacheKey, normalized, 'firestore');
          return {
            game: normalized,
            fromCache: false,
            stale: false,
            quotaExceeded: false,
            offline: false,
            errorMessage: null,
          };
        }

        const staticMatch = otherGames.find((g) => g.id === gameId);
        if (staticMatch) {
          return {
            game: normalizePublicGame(staticMatch.id, staticMatch),
            fromCache: false,
            stale: false,
            quotaExceeded: false,
            offline: false,
            errorMessage: null,
          };
        }

        return {
          game: null,
          fromCache: false,
          stale: false,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
        };
      } catch (err) {
        const quotaExceeded = isFirestoreQuotaError(err);
        const offline = isFirestoreUnavailableError(err) || isNavigatorOffline();
        console.warn(
          '[CatalogService] Falha controlada ao carregar jogo:',
          quotaExceeded ? 'quota-exceeded' : offline ? 'offline' : 'query-error'
        );

        const fallbackMatch =
          catalogEntry?.data.items.find((g) => g.id === gameId) ||
          singleEntry?.data ||
          (() => {
            const local = otherGames.find((g) => g.id === gameId);
            return local ? normalizePublicGame(local.id, local) : null;
          })();

        if (fallbackMatch) {
          return {
            game: fallbackMatch,
            fromCache: true,
            stale: true,
            quotaExceeded,
            offline,
            errorMessage: null,
          };
        }

        return {
          game: null,
          fromCache: false,
          stale: false,
          quotaExceeded,
          offline,
          errorMessage: quotaExceeded
            ? 'Limite diário de leituras do banco de dados atingido. Tente abrir este jogo novamente em instantes.'
            : 'Não foi possível carregar este jogo no momento. Verifique sua conexão.',
        };
      }
    })();

    inFlightSingleGameRequests.set(gameId, promise);
    try {
      return await promise;
    } finally {
      inFlightSingleGameRequests.delete(gameId);
    }
  },

  /**
   * Resolves a game by its Firestore document ID or by its friendly SEO slug (/jogo/:slug).
   * Checks getGameById first, then searches the cached catalog and static fallback list.
   */
  async getGameByIdOrSlug(identifier: string): Promise<SingleGameLoadResult> {
    const cleanId = String(identifier || '').trim();
    if (!cleanId) {
      return {
        game: null,
        fromCache: false,
        stale: false,
        quotaExceeded: false,
        offline: isNavigatorOffline(),
        errorMessage: 'Jogo inválido.',
      };
    }

    const directResult = await this.getGameById(cleanId);
    if (directResult.game || directResult.errorMessage) {
      return directResult;
    }

    const normalizedTarget = slugifyText(cleanId);
    if (!normalizedTarget) {
      return directResult;
    }

    const catalogRes = await this.getGamesCatalog();
    const matchedFromCatalog = catalogRes.items.find(
      (g) =>
        slugifyText(g.id) === normalizedTarget || getGameSlug(g) === normalizedTarget
    );
    if (matchedFromCatalog) {
      return {
        game: matchedFromCatalog,
        fromCache: catalogRes.fromCache,
        stale: catalogRes.stale,
        quotaExceeded: catalogRes.quotaExceeded,
        offline: catalogRes.offline,
        errorMessage: null,
      };
    }

    const matchedStatic = otherGames.find(
      (g) =>
        slugifyText(g.id) === normalizedTarget ||
        slugifyText(g.title) === normalizedTarget
    );
    if (matchedStatic) {
      return {
        game: normalizePublicGame(matchedStatic.id, matchedStatic),
        fromCache: false,
        stale: false,
        quotaExceeded: false,
        offline: isNavigatorOffline(),
        errorMessage: null,
      };
    }

    return directResult;
  },

  /**
   * Loads banners catalog using IndexedDB cache + single-flight deduplication + getDocs(limit(20)).
   */
  async getBannersCatalog(options?: {
    forceRefresh?: boolean;
  }): Promise<CatalogLoadResult<PublicBannerItem>> {
    const forceRefresh = Boolean(options?.forceRefresh);
    const flightKey = forceRefresh ? 'force' : 'default';

    const existingFlight = inFlightBannersRequests.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = (async (): Promise<CatalogLoadResult<PublicBannerItem>> => {
      const cached = await CatalogCache.getEntry<PublicBannerItem[]>(BANNERS_CATALOG_CACHE_KEY);

      if (!forceRefresh && cached && !CatalogCache.isExpired(cached)) {
        return {
          items: cached.data,
          fromCache: true,
          stale: false,
          hasMore: false,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: cached.source === 'server' ? 'server' : 'indexeddb',
          updatedAt: cached.updatedAt,
        };
      }

      if (isNavigatorOffline()) {
        if (cached && cached.data.length > 0) {
          return {
            items: cached.data,
            fromCache: true,
            stale: true,
            hasMore: false,
            quotaExceeded: false,
            offline: true,
            errorMessage: null,
            source: 'indexeddb',
            updatedAt: cached.updatedAt,
          };
        }
        return {
          items: [],
          fromCache: false,
          stale: false,
          hasMore: false,
          quotaExceeded: false,
          offline: true,
          errorMessage: null,
          source: 'fallback',
        };
      }

      const serverData = await tryFetchSharedServerCatalog();
      if (serverData?.available && Array.isArray(serverData.banners)) {
        const saved = await CatalogCache.setEntry(
          BANNERS_CATALOG_CACHE_KEY,
          serverData.banners,
          'server'
        );
        return {
          items: serverData.banners,
          fromCache: false,
          stale: false,
          hasMore: false,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: 'server',
          updatedAt: saved.updatedAt,
        };
      }

      try {
        const q = query(collection(db, 'banners'), orderBy(documentId()), limit(20));
        const snap = await getDocs(q);
        const banners = sortPublicBanners(
          snap.docs
            .map((docSnap) => normalizePublicBanner(docSnap.id, docSnap.data()))
            .filter((b) => b.active !== false)
        );
        const saved = await CatalogCache.setEntry(BANNERS_CATALOG_CACHE_KEY, banners, 'firestore');

        return {
          items: banners,
          fromCache: false,
          stale: false,
          hasMore: false,
          quotaExceeded: false,
          offline: false,
          errorMessage: null,
          source: 'firestore',
          updatedAt: saved.updatedAt,
        };
      } catch (err) {
        const quotaExceeded = isFirestoreQuotaError(err);
        const offline = isFirestoreUnavailableError(err) || isNavigatorOffline();
        console.warn(
          '[CatalogService] Falha controlada ao consultar banners no Firestore:',
          quotaExceeded ? 'quota-exceeded' : offline ? 'offline' : 'query-error'
        );

        if (cached && cached.data.length > 0) {
          return {
            items: cached.data,
            fromCache: true,
            stale: true,
            hasMore: false,
            quotaExceeded,
            offline,
            errorMessage: null,
            source: 'indexeddb',
            updatedAt: cached.updatedAt,
          };
        }

        return {
          items: [],
          fromCache: false,
          stale: false,
          hasMore: false,
          quotaExceeded,
          offline,
          errorMessage: null,
          source: 'fallback',
        };
      }
    })();

    inFlightBannersRequests.set(flightKey, promise);
    try {
      return await promise;
    } finally {
      inFlightBannersRequests.delete(flightKey);
    }
  },

  // ---------------------------------------------------------------------------
  // Admin Synchronization & Cache Invalidation
  // ---------------------------------------------------------------------------

  async syncGamesFromAdmin(rawGames: Array<{ id: string } & Record<string, any>>): Promise<void> {
    const normalized = sortPublicGames(
      rawGames
        .map((g) => normalizePublicGame(g.id, g))
        .filter((g) => g.active !== false)
    );
    await CatalogCache.setEntry<GamesCatalogPayload>(
      GAMES_CATALOG_CACHE_KEY,
      {
        items: normalized,
        hasMore: false,
        lastCursorId: null,
      },
      'admin_sync'
    );
    await CatalogCache.invalidateByPrefix(GAME_ITEM_CACHE_PREFIX);
    CatalogCache.emitSync('games', 'updated');
  },

  async upsertCachedGame(game: { id: string } & Record<string, any>): Promise<void> {
    if (!game?.id) return;
    const normalized = normalizePublicGame(game.id, game);
    const existing = await CatalogCache.getEntry<GamesCatalogPayload>(GAMES_CATALOG_CACHE_KEY);
    if (existing) {
      const nextItems =
        normalized.active === false
          ? existing.data.items.filter((g) => g.id !== normalized.id)
          : mergeGamesById(
              existing.data.items.filter((g) => g.id !== normalized.id),
              [normalized]
            );

      await CatalogCache.setEntry<GamesCatalogPayload>(
        GAMES_CATALOG_CACHE_KEY,
        {
          items: nextItems,
          hasMore: existing.data.hasMore,
          lastCursorId: existing.data.lastCursorId,
        },
        'admin_sync'
      );
    }
    if (normalized.active === false) {
      await CatalogCache.invalidateEntry(`${GAME_ITEM_CACHE_PREFIX}${normalized.id}`);
    } else {
      await CatalogCache.setEntry(`${GAME_ITEM_CACHE_PREFIX}${normalized.id}`, normalized, 'admin_sync');
    }
    CatalogCache.emitSync('games', 'updated');
  },

  async removeCachedGame(gameId: string): Promise<void> {
    if (!gameId) return;
    const existing = await CatalogCache.getEntry<GamesCatalogPayload>(GAMES_CATALOG_CACHE_KEY);
    if (existing) {
      await CatalogCache.setEntry<GamesCatalogPayload>(
        GAMES_CATALOG_CACHE_KEY,
        {
          items: existing.data.items.filter((g) => g.id !== gameId),
          hasMore: existing.data.hasMore,
          lastCursorId: existing.data.lastCursorId,
        },
        'admin_sync'
      );
    }
    await CatalogCache.invalidateEntry(`${GAME_ITEM_CACHE_PREFIX}${gameId}`);
    CatalogCache.emitSync('games', 'updated');
  },

  async syncBannersFromAdmin(rawBanners: Array<{ id: string } & Record<string, any>>): Promise<void> {
    const normalized = sortPublicBanners(
      rawBanners
        .map((b) => normalizePublicBanner(b.id, b))
        .filter((b) => b.active !== false)
    );
    await CatalogCache.setEntry(BANNERS_CATALOG_CACHE_KEY, normalized, 'admin_sync');
    CatalogCache.emitSync('banners', 'updated');
  },

  async invalidateAllCaches(): Promise<void> {
    await CatalogCache.clearAll();
    CatalogCache.emitSync('all', 'invalidated');
  },

  async notifyServerCatalogInvalidation(idToken?: string | null): Promise<void> {
    if (serverPublicCatalogDisabled || isSameOriginStaticFallbackLikely() || !idToken) {
      return;
    }
    try {
      const url = buildPublisherApiUrl('/api/public/catalog/invalidate');
      await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
    } catch {
      // Non-blocking: local cache is already synchronized
    }
  },

  subscribeUpdates(
    scope: 'games' | 'banners' | 'all',
    callback: (event: CatalogSyncEvent) => void
  ): () => void {
    return CatalogCache.subscribe((evt) => {
      if (evt.scope === 'all' || scope === 'all' || evt.scope === scope) {
        callback(evt);
      }
    });
  },
};
