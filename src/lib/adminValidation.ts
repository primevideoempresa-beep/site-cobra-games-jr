import { sanitizeSlug } from './storageService';

export interface UrlValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
  warning?: string;
}

export interface UrlValidationOptions {
  required?: boolean;
  allowRelative?: boolean;
  allowDataImage?: boolean;
  fieldLabel?: string;
  expectedHostIncludes?: string;
}

const DANGEROUS_PROTOCOL_REGEX = /^\s*(javascript|vbscript|file|blob|data:(?!image\/(jpeg|jpg|png|webp|gif|svg\+xml);base64,))/i;

/**
 * Validates and normalizes URLs before writing to Firestore.
 * Blocks unsafe schemes (javascript:, vbscript:, non-image data: URIs) and malformed URLs.
 */
export function validateSafeUrl(
  rawValue: string | undefined | null,
  options: UrlValidationOptions = {}
): UrlValidationResult {
  const {
    required = false,
    allowRelative = true,
    allowDataImage = false,
    fieldLabel = 'Link',
    expectedHostIncludes,
  } = options;

  const trimmed = String(rawValue ?? '').trim();

  if (!trimmed) {
    if (required) {
      return { valid: false, normalized: '', error: `${fieldLabel} é obrigatório.` };
    }
    return { valid: true, normalized: '' };
  }

  if (/^\s*(javascript|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: `${fieldLabel} contém um protocolo não permitido por segurança.`,
    };
  }

  if (trimmed.startsWith('data:')) {
    if (
      allowDataImage &&
      /^data:image\/(jpeg|jpg|png|webp|gif|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(trimmed)
    ) {
      return { valid: true, normalized: trimmed };
    }
    return {
      valid: false,
      normalized: trimmed,
      error: `${fieldLabel} usa um formato de dados inválido ou não suportado.`,
    };
  }

  if (DANGEROUS_PROTOCOL_REGEX.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: `${fieldLabel} contém um esquema inseguro.`,
    };
  }

  if (trimmed.startsWith('/')) {
    if (!allowRelative) {
      return {
        valid: false,
        normalized: trimmed,
        error: `${fieldLabel} deve começar com https:// ou http://.`,
      };
    }
    if (trimmed.startsWith('//') || /\s/.test(trimmed)) {
      return {
        valid: false,
        normalized: trimmed,
        error: `${fieldLabel} contém caminho relativo inválido.`,
      };
    }
    return { valid: true, normalized: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalized: trimmed,
        error: `${fieldLabel} deve utilizar protocolo https:// ou http://.`,
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: trimmed,
        error: `${fieldLabel} não possui um domínio válido.`,
      };
    }

    let warning: string | undefined;
    if (
      expectedHostIncludes &&
      !parsed.hostname.toLowerCase().includes(expectedHostIncludes.toLowerCase())
    ) {
      warning = `Atenção: o domínio informado não parece ser ${expectedHostIncludes}.`;
    }

    return { valid: true, normalized: parsed.toString(), warning };
  } catch {
    return {
      valid: false,
      normalized: trimmed,
      error: `${fieldLabel} não é uma URL válida (use https://... ou caminho interno /...).`,
    };
  }
}

export function normalizeComparableTitle(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export interface DuplicateCheckResult<T extends { id: string; title?: string }> {
  isDuplicate: boolean;
  matchedGame?: T;
  reason?: string;
}

/**
 * Prevents duplicate game registrations by comparing normalized title and generated slug.
 */
export function findDuplicateGame<T extends { id: string; title?: string }>(
  candidateTitle: string,
  existingGames: T[],
  excludeId?: string | null
): DuplicateCheckResult<T> {
  const normalizedTitle = normalizeComparableTitle(candidateTitle);
  const candidateSlug = sanitizeSlug(candidateTitle);
  if (!normalizedTitle) return { isDuplicate: false };

  for (const game of existingGames) {
    if (!game || (excludeId && game.id === excludeId)) continue;
    const existingTitle = normalizeComparableTitle(game.title || '');
    const existingSlug = sanitizeSlug(game.title || game.id || '');
    const existingIdNorm = sanitizeSlug(game.id || '');

    if (existingTitle && existingTitle === normalizedTitle) {
      return {
        isDuplicate: true,
        matchedGame: game,
        reason: `Já existe um jogo cadastrado com o nome "${game.title}".`,
      };
    }

    if (
      candidateSlug &&
      (existingSlug === candidateSlug || existingIdNorm === candidateSlug)
    ) {
      return {
        isDuplicate: true,
        matchedGame: game,
        reason: `Já existe um jogo com endereço/slug semelhante ("${game.title || game.id}").`,
      };
    }
  }

  return { isDuplicate: false };
}

export interface GameCompletenessIssue {
  key: 'image' | 'description' | 'link' | 'category';
  label: string;
  severity: 'error' | 'warning';
}

export interface GameCompletenessReport {
  isComplete: boolean;
  score: number;
  issues: GameCompletenessIssue[];
  missingImage: boolean;
  missingDescription: boolean;
  missingLinks: boolean;
}

/**
 * Inspects a game record to identify missing cover image or incomplete catalog metadata.
 */
export function analyzeGameCompleteness(game: {
  title?: string;
  category?: string;
  description?: string;
  image?: string;
  iframeUrl?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
}): GameCompletenessReport {
  const issues: GameCompletenessIssue[] = [];

  const missingImage = !String(game.image || '').trim();
  const missingDescription = String(game.description || '').trim().length < 15;
  const hasAnyLink = Boolean(
    String(game.iframeUrl || '').trim() ||
      String(game.playStoreUrl || '').trim() ||
      String(game.appStoreUrl || '').trim()
  );
  const missingLinks = !hasAnyLink;
  const missingCategory = !String(game.category || '').trim();

  if (missingImage) {
    issues.push({ key: 'image', label: 'Sem imagem de capa', severity: 'error' });
  }
  if (missingLinks) {
    issues.push({
      key: 'link',
      label: 'Sem link de jogo online ou loja',
      severity: 'error',
    });
  }
  if (missingDescription) {
    issues.push({
      key: 'description',
      label: 'Descrição ausente ou muito curta',
      severity: 'warning',
    });
  }
  if (missingCategory) {
    issues.push({ key: 'category', label: 'Sem categoria definida', severity: 'error' });
  }

  const totalChecks = 4;
  const passed = totalChecks - issues.length;
  const score = Math.round((passed / totalChecks) * 100);

  return {
    isComplete: issues.length === 0,
    score,
    issues,
    missingImage,
    missingDescription,
    missingLinks,
  };
}

/**
 * Builds a clean Firestore update payload that preserves untouched fields from the original document
 * while applying edited values safely (never overwriting createdAt or sending undefined).
 */
export function buildSafeGameUpdatePayload(
  originalGame: Record<string, any> | null,
  editedFields: Record<string, any>
): Record<string, any> {
  const base: Record<string, any> = originalGame ? { ...originalGame } : {};
  const merged: Record<string, any> = { ...base, ...editedFields };

  // Strip document metadata that must never be overwritten during an edit
  delete merged.id;
  if (originalGame) {
    delete merged.createdAt;
  }

  // Normalize numeric order
  if ('order' in merged) {
    const parsedOrder = Number(merged.order);
    merged.order = Number.isFinite(parsedOrder) ? Math.max(0, Math.trunc(parsedOrder)) : 0;
  }

  // Normalize booleans
  if ('active' in merged) merged.active = merged.active !== false;
  if ('isFeatured' in merged) merged.isFeatured = Boolean(merged.isFeatured);
  if ('isUnderMaintenance' in merged) merged.isUnderMaintenance = Boolean(merged.isUnderMaintenance);

  // Trim string fields safely
  const stringKeys = [
    'title',
    'category',
    'description',
    'stats',
    'image',
    'icon',
    'bannerUrl',
    'iframeUrl',
    'playStoreUrl',
    'appStoreUrl',
    'gameFileUrl',
    'version',
    'maintenanceMessage',
    'displayMode',
  ];

  for (const key of stringKeys) {
    if (typeof merged[key] === 'string') {
      merged[key] = merged[key].trim();
    }
  }

  // Remove undefined values (Firestore rejects undefined)
  return Object.fromEntries(
    Object.entries(merged).filter(([, value]) => value !== undefined)
  );
}

/**
 * Extracts all asset URLs linked to a game document (cover, icon, banner, zip package).
 */
export function extractGameAssetUrls(game: {
  image?: string;
  icon?: string;
  bannerUrl?: string;
  gameFileUrl?: string;
  iframeUrl?: string;
}): string[] {
  const candidates = [
    game.image,
    game.icon,
    game.bannerUrl,
    game.gameFileUrl,
    game.iframeUrl,
  ];
  return candidates
    .map((u) => String(u || '').trim())
    .filter((u) => u.length > 0 && !u.startsWith('data:'));
}
