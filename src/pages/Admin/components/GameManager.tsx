import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Loader2,
  Gamepad2,
  Star,
  Image as ImageIcon,
  Wrench,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Archive,
  Search,
  Eye,
  EyeOff,
  Copy,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  LayoutGrid,
  List as ListIcon,
  Filter,
  ArrowUpDown,
  Globe,
  Smartphone,
  ShieldAlert,
  Sparkles,
  Link2,
  Calendar,
  FolderOpen,
  Info,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import { useAuth } from '../../../context/AuthContext';
import {
  OperationType,
  buildFirestoreErrorInfo,
  getFriendlyFirestoreErrorMessage,
} from '../../../lib/firestoreError';
import { LoggerService } from '../../../services/logger';
import { CatalogService } from '../../../services/catalogService';
import { uploadImageFile } from '../../../lib/imageUpload';
import type { GameDisplayMode } from '../../../data';
import { GAME_DISPLAY_PRESETS } from '../../../components/GameStageViewport';
import {
  inspectGameZipInBrowser,
  uploadGameZipUnified,
  checkStorageHealth,
  sanitizeSlug,
  findExclusiveStoragePaths,
  deleteExclusiveGameStorageFiles,
  type ZipVerificationResult,
  type UploadProgress,
} from '../../../lib/storageService';
import {
  validateSafeUrl,
  findDuplicateGame,
  analyzeGameCompleteness,
  buildSafeGameUpdatePayload,
  extractGameAssetUrls,
} from '../../../lib/adminValidation';
import { buildPublisherApiUrl } from '../../../lib/publisherApi';
import { getGameCanonicalPath, getGameFriendlyPath, buildAbsoluteUrl } from '../../../lib/seo';
import { toast } from 'sonner';

export interface Game {
  id: string;
  title: string;
  stats: string;
  description: string;
  category: string;
  image: string;
  icon?: string;
  bannerUrl?: string;
  gameFileUrl?: string;
  isFeatured: boolean;
  active?: boolean;
  playStoreUrl?: string;
  appStoreUrl?: string;
  iframeUrl?: string;
  displayMode?: GameDisplayMode | 'landscape' | 'portrait' | 'responsive' | 'external';
  version?: string;
  order?: number;
  isUnderMaintenance?: boolean;
  maintenanceMessage?: string;
  createdAt?: any;
  updatedAt?: any;
  [key: string]: any;
}

const VALID_ADMIN_DISPLAY_MODES = new Set<string>(GAME_DISPLAY_PRESETS.map((p) => p.value));

function normalizeAdminDisplayMode(raw?: string): GameDisplayMode {
  if (!raw) return 'auto';
  if (VALID_ADMIN_DISPLAY_MODES.has(raw)) return raw as GameDisplayMode;
  if (raw === 'landscape') return '16:9';
  if (raw === 'portrait') return '9:16';
  if (raw === 'external') return 'expand';
  return 'auto';
}

interface ManagedCategory {
  id: string;
  name: string;
  slug?: string;
  active?: boolean;
}

interface GameManagerProps {
  sharedGames?: any[];
  sharedBanners?: any[];
  managedCategories?: ManagedCategory[];
}

type StatusFilter = 'all' | 'published' | 'unpublished' | 'featured' | 'maintenance' | 'incomplete';
type SortOption = 'order_asc' | 'alpha_asc' | 'alpha_desc' | 'newest' | 'oldest';
type ModalTab = 'info' | 'media' | 'links' | 'publish';

const DEFAULT_CATEGORIES = ['Ação', 'Aventura', 'Corrida', 'Arcade', 'Casual', 'Estratégia', '3D'];

const formatGameDate = (ts: any): string => {
  if (!ts) return '—';
  try {
    const d =
      typeof ts?.toDate === 'function'
        ? ts.toDate()
        : typeof ts?.seconds === 'number'
        ? new Date(ts.seconds * 1000)
        : ts instanceof Date
        ? ts
        : typeof ts === 'string'
        ? new Date(ts)
        : null;
    if (!d || Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '—';
  }
};

const getTimestampMs = (ts: any): number => {
  if (!ts) return 0;
  try {
    if (typeof ts?.toMillis === 'function') return ts.toMillis();
    if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
    if (ts instanceof Date) return ts.getTime();
    if (typeof ts === 'string') {
      const parsed = Date.parse(ts);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
  } catch {
    return 0;
  }
  return 0;
};

const formatFileSize = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const GameManager: React.FC<GameManagerProps> = ({
  sharedGames,
  sharedBanners,
  managedCategories = [],
}) => {
  const { isAdmin } = useAuth();
  const [localGames, setLocalGames] = useState<Game[]>([]);
  const [localBanners, setLocalBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(!sharedGames);

  // Filters, search, sorting, view mode
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('order_asc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab>('info');
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [previewGame, setPreviewGame] = useState<Game | null>(null);
  const [gameToDelete, setGameToDelete] = useState<Game | null>(null);

  // Operation locks & feedback
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteLockRef = useRef(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<'image' | 'bannerUrl' | 'icon' | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formWarnings, setFormWarnings] = useState<Record<string, string>>({});

  // ZIP upload state
  const [selectedZip, setSelectedZip] = useState<File | null>(null);
  const [zipInspecting, setZipInspecting] = useState(false);
  const [zipUploading, setZipUploading] = useState(false);
  const [zipVerification, setZipVerification] = useState<ZipVerificationResult | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [storageStatus, setStorageStatus] = useState<{
    available: boolean;
    message: string;
    consoleUrl: string;
  } | null>(null);

  // Custom category inline toggle inside edit modal
  const [customCategoryMode, setCustomCategoryMode] = useState(false);

  // Form state
  const [formData, setFormData] = useState<Partial<Game>>({
    title: '',
    stats: 'Novo Lançamento',
    description: '',
    category: 'Ação',
    image: '',
    icon: '',
    bannerUrl: '',
    gameFileUrl: '',
    isFeatured: false,
    active: true,
    playStoreUrl: '',
    appStoreUrl: '',
    iframeUrl: '',
    displayMode: 'auto',
    version: '1.0.0',
    order: 0,
    isUnderMaintenance: false,
    maintenanceMessage: '',
  });

  // Subscribe to games only if sharedGames wasn't provided
  useEffect(() => {
    if (sharedGames !== undefined) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'games'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Game));
        setLocalGames(list);
        setLoading(false);
        CatalogService.syncGamesFromAdmin(list).catch(() => {});
      },
      (err) => {
        console.error('Error listening games:', buildFirestoreErrorInfo(err, OperationType.LIST, 'games'));
        toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao carregar catálogo de jogos.'));
        setLoading(false);
      }
    );
    return unsub;
  }, [sharedGames]);

  // Fetch banners once if sharedBanners wasn't passed (needed for shared Storage file protection on delete)
  useEffect(() => {
    if (sharedBanners !== undefined) return;
    getDocs(collection(db, 'banners'))
      .then((snap) => setLocalBanners(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => {});
  }, [sharedBanners]);

  useEffect(() => {
    checkStorageHealth()
      .then((h) => setStorageStatus({ available: h.available, message: h.message, consoleUrl: h.consoleUrl }))
      .catch(() => {});
  }, []);

  // Close modals on Escape key unless saving/deleting
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (gameToDelete && !isDeleting) {
        setGameToDelete(null);
      } else if (previewGame) {
        setPreviewGame(null);
      } else if (isModalOpen && !isSaving && !zipUploading) {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameToDelete, isDeleting, previewGame, isModalOpen, isSaving, zipUploading]);

  const games: Game[] = useMemo(() => {
    const raw = (sharedGames ?? localGames) as Game[];
    return [...raw].sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : 999;
      const orderB = typeof b.order === 'number' ? b.order : 999;
      if (orderA !== orderB) return orderA - orderB;
      return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
    });
  }, [sharedGames, localGames]);

  const banners = useMemo(() => sharedBanners ?? localBanners, [sharedBanners, localBanners]);

  // Dynamic merged category list (managed Firestore categories + default categories + any category currently on games)
  const availableCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    managedCategories.forEach((c) => {
      if (c?.name?.trim()) set.add(c.name.trim());
    });
    games.forEach((g) => {
      if (g?.category?.trim()) set.add(g.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [managedCategories, games]);

  // Catalog KPIs
  const metrics = useMemo(() => {
    let published = 0;
    let unpublished = 0;
    let maintenance = 0;
    let incomplete = 0;
    let featured = 0;

    for (const g of games) {
      if (g.active === false) unpublished++;
      else published++;
      if (g.isUnderMaintenance) maintenance++;
      if (g.isFeatured) featured++;
      if (!analyzeGameCompleteness(g).isComplete) incomplete++;
    }

    return { total: games.length, published, unpublished, maintenance, incomplete, featured };
  }, [games]);

  // Filtered and sorted games
  const filteredGames = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const filtered = games.filter((g) => {
      if (q) {
        const hay = `${g.title || ''} ${g.category || ''} ${g.description || ''} ${g.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (categoryFilter !== 'all' && (g.category || '') !== categoryFilter) {
        return false;
      }

      if (statusFilter === 'published' && g.active === false) return false;
      if (statusFilter === 'unpublished' && g.active !== false) return false;
      if (statusFilter === 'featured' && !g.isFeatured) return false;
      if (statusFilter === 'maintenance' && !g.isUnderMaintenance) return false;
      if (statusFilter === 'incomplete' && analyzeGameCompleteness(g).isComplete) return false;

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'alpha_asc':
          return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
        case 'alpha_desc':
          return String(b.title || '').localeCompare(String(a.title || ''), 'pt-BR');
        case 'newest':
          return getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
        case 'oldest':
          return getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt);
        case 'order_asc':
        default: {
          const orderA = typeof a.order === 'number' ? a.order : 999;
          const orderB = typeof b.order === 'number' ? b.order : 999;
          if (orderA !== orderB) return orderA - orderB;
          return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
        }
      }
    });
    return sorted;
  }, [games, searchTerm, categoryFilter, statusFilter, sortBy]);

  // Storage impact analysis for the game currently selected for deletion
  const deleteStorageAnalysis = useMemo(() => {
    if (!gameToDelete) return null;
    const candidateUrls = extractGameAssetUrls(gameToDelete);
    const otherUrls: string[] = [];

    for (const other of games) {
      if (other.id === gameToDelete.id) continue;
      otherUrls.push(...extractGameAssetUrls(other));
    }
    for (const b of banners) {
      if (b?.imageUrl) otherUrls.push(String(b.imageUrl));
    }

    return findExclusiveStoragePaths(candidateUrls, otherUrls);
  }, [gameToDelete, games, banners]);

  const notifyPublicCacheSync = useCallback(async () => {
    const token = await auth.currentUser?.getIdToken().catch(() => null);
    await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
  }, []);

  // Open modal for Create or Edit
  const handleOpenModal = (game?: Game) => {
    setFormErrors({});
    setFormWarnings({});
    setSelectedZip(null);
    setZipVerification(null);
    setZipError(null);
    setUploadProgress(null);
    setModalTab('info');
    setCustomCategoryMode(false);

    if (game) {
      setEditingGame(game);
      setFormData({
        ...game,
        title: game.title || '',
        category: game.category || 'Ação',
        description: game.description || '',
        stats: game.stats || '',
        image: game.image || '',
        icon: game.icon || '',
        bannerUrl: game.bannerUrl || '',
        gameFileUrl: game.gameFileUrl || '',
        iframeUrl: game.iframeUrl || '',
        playStoreUrl: game.playStoreUrl || '',
        appStoreUrl: game.appStoreUrl || '',
        displayMode: normalizeAdminDisplayMode(game.displayMode),
        version: game.version || '1.0.0',
        order: typeof game.order === 'number' ? game.order : 0,
        active: game.active !== false,
        isFeatured: Boolean(game.isFeatured),
        isUnderMaintenance: Boolean(game.isUnderMaintenance),
        maintenanceMessage: game.maintenanceMessage || '',
      });
    } else {
      setEditingGame(null);
      const nextOrder =
        games.length > 0
          ? Math.max(...games.map((g) => (typeof g.order === 'number' ? g.order : 0))) + 1
          : 0;
      setFormData({
        title: '',
        stats: 'Novo Lançamento',
        description: '',
        category: availableCategories[0] || 'Ação',
        image: '',
        icon: '',
        bannerUrl: '',
        gameFileUrl: '',
        isFeatured: false,
        active: true,
        playStoreUrl: '',
        appStoreUrl: '',
        iframeUrl: '',
        displayMode: 'auto',
        version: '1.0.0',
        order: nextOrder,
        isUnderMaintenance: false,
        maintenanceMessage: '',
      });
    }
    setIsModalOpen(true);
  };

  // Validate all fields before save
  const validateForm = (): { valid: boolean; errors: Record<string, string>; warnings: Record<string, string> } => {
    const errors: Record<string, string> = {};
    const warnings: Record<string, string> = {};

    const cleanTitle = String(formData.title || '').trim();
    const cleanCategory = String(formData.category || '').trim();

    if (!cleanTitle) {
      errors.title = 'O nome do jogo é obrigatório.';
    } else if (cleanTitle.length > 150) {
      errors.title = 'O nome do jogo deve ter no máximo 150 caracteres.';
    } else {
      const dupCheck = findDuplicateGame(cleanTitle, games, editingGame?.id);
      if (dupCheck.isDuplicate) {
        errors.title = dupCheck.reason || 'Já existe um jogo com este nome no catálogo.';
      }
    }

    if (!cleanCategory) {
      errors.category = 'Selecione ou informe uma categoria.';
    } else if (cleanCategory.length > 60) {
      errors.category = 'A categoria deve ter no máximo 60 caracteres.';
    }

    if (formData.description && formData.description.length > 2000) {
      errors.description = 'A descrição deve ter no máximo 2000 caracteres.';
    }

    // URL validations
    const imageCheck = validateSafeUrl(formData.image, {
      fieldLabel: 'URL da Capa',
      allowRelative: true,
      allowDataImage: true,
    });
    if (!imageCheck.valid && imageCheck.error) errors.image = imageCheck.error;

    const iconCheck = validateSafeUrl(formData.icon, {
      fieldLabel: 'URL do Ícone',
      allowRelative: true,
      allowDataImage: true,
    });
    if (!iconCheck.valid && iconCheck.error) errors.icon = iconCheck.error;

    const bannerCheck = validateSafeUrl(formData.bannerUrl, {
      fieldLabel: 'URL do Banner',
      allowRelative: true,
      allowDataImage: true,
    });
    if (!bannerCheck.valid && bannerCheck.error) errors.bannerUrl = bannerCheck.error;

    const iframeCheck = validateSafeUrl(formData.iframeUrl, {
      fieldLabel: 'Endereço do Jogo Online',
      allowRelative: true,
      allowDataImage: false,
    });
    if (!iframeCheck.valid && iframeCheck.error) errors.iframeUrl = iframeCheck.error;

    const playCheck = validateSafeUrl(formData.playStoreUrl, {
      fieldLabel: 'Link da Play Store',
      allowRelative: false,
      expectedHostIncludes: 'play.google.com',
    });
    if (!playCheck.valid && playCheck.error) errors.playStoreUrl = playCheck.error;
    if (playCheck.warning) warnings.playStoreUrl = playCheck.warning;

    const appCheck = validateSafeUrl(formData.appStoreUrl, {
      fieldLabel: 'Link da App Store',
      allowRelative: false,
      expectedHostIncludes: 'apple.com',
    });
    if (!appCheck.valid && appCheck.error) errors.appStoreUrl = appCheck.error;
    if (appCheck.warning) warnings.appStoreUrl = appCheck.warning;

    const fileCheck = validateSafeUrl(formData.gameFileUrl, {
      fieldLabel: 'Link do Arquivo do Jogo',
      allowRelative: true,
      allowDataImage: false,
    });
    if (!fileCheck.valid && fileCheck.error) errors.gameFileUrl = fileCheck.error;

    setFormErrors(errors);
    setFormWarnings(warnings);
    return { valid: Object.keys(errors).length === 0, errors, warnings };
  };

  // Image upload helper for modal fields (image / bannerUrl / icon)
  const handleModalImageUpload = async (field: 'image' | 'bannerUrl' | 'icon', file?: File) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const uploadType = field === 'bannerUrl' ? 'banner' : 'cover';
      const label = formData.title || field;
      const res = await uploadImageFile(file, uploadType, label);
      setFormData((prev) => ({ ...prev, [field]: res.imageUrl }));
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      if (res.warning) {
        toast.warning(res.warning, { duration: 7000 });
      } else {
        toast.success('Imagem enviada e vinculada com sucesso.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao enviar imagem.');
    } finally {
      setUploadingField(null);
    }
  };

  // Quick cover upload directly from table/card row
  const handleQuickCoverUpload = async (game: Game, file?: File) => {
    if (!file || !isAdmin) return;
    setTogglingId(game.id);
    try {
      const uploadRes = await uploadImageFile(file, 'cover', game.title || 'cover');
      await updateDoc(doc(db, 'games', game.id), {
        image: uploadRes.imageUrl,
        updatedAt: serverTimestamp(),
      });
      await CatalogService.upsertCachedGame({ ...game, image: uploadRes.imageUrl }).catch(() => {});
      await notifyPublicCacheSync();
      setBrokenImages((prev) => ({ ...prev, [game.id]: false }));
      if (uploadRes.warning) toast.warning(uploadRes.warning, { duration: 7000 });
      toast.success(`Capa de "${game.title}" atualizada!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar imagem de capa.');
    } finally {
      setTogglingId(null);
    }
  };

  // ZIP selection & pre-flight browser inspection
  const handleZipSelect = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setZipError('Selecione um pacote válido no formato .zip.');
      return;
    }
    setSelectedZip(file);
    setZipError(null);
    setZipVerification(null);
    setZipInspecting(true);
    try {
      const result = await inspectGameZipInBrowser(file);
      setZipVerification(result);
      if (!result.isApto && result.errorMessage) {
        setZipError(result.errorMessage);
      } else {
        toast.success(`Pacote "${file.name}" verificado (${result.totalFiles} arquivos).`);
      }
    } catch (err: any) {
      setZipError(err?.message || 'Erro ao inspecionar o arquivo ZIP.');
    } finally {
      setZipInspecting(false);
    }
  };

  // Save (Create or Edit)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Ação restrita a administradores autorizados.');
      return;
    }
    if (isSaving || zipUploading) return;

    const validation = validateForm();
    if (!validation.valid) {
      const firstKey = Object.keys(validation.errors)[0];
      if (firstKey === 'title' || firstKey === 'category' || firstKey === 'description') {
        setModalTab('info');
      } else if (firstKey === 'image' || firstKey === 'bannerUrl' || firstKey === 'icon') {
        setModalTab('media');
      } else if (
        firstKey === 'iframeUrl' ||
        firstKey === 'playStoreUrl' ||
        firstKey === 'appStoreUrl' ||
        firstKey === 'gameFileUrl'
      ) {
        setModalTab('links');
      }
      toast.error(validation.errors[firstKey] || 'Revise os campos destacados antes de salvar.');
      return;
    }

    setIsSaving(true);
    let finalIframeUrl = formData.iframeUrl || '';
    let finalGameFileUrl = formData.gameFileUrl || '';

    try {
      // Handle ZIP package upload if selected
      if (selectedZip) {
        if (zipVerification && !zipVerification.isApto) {
          toast.error(zipVerification.errorMessage || 'O arquivo ZIP não passou na verificação de segurança.');
          setIsSaving(false);
          return;
        }
        setZipUploading(true);
        try {
          const token = await auth.currentUser?.getIdToken();
          if (!token) throw new Error('Sessão expirada. Faça login novamente para publicar arquivos.');

          const uploadRes = await uploadGameZipUnified(
            selectedZip,
            String(formData.title || 'jogo'),
            token,
            (progress) => setUploadProgress(progress)
          );

          if (!uploadRes.success) {
            throw new Error(uploadRes.error || 'Falha no envio do arquivo do jogo.');
          }
          if (uploadRes.iframeUrl) {
            finalIframeUrl = uploadRes.iframeUrl;
          }
          if (uploadRes.slug) {
            finalGameFileUrl = `games/${uploadRes.slug}.zip`;
          }
          if (uploadRes.storageWarning) {
            toast.warning(uploadRes.storageWarning, { duration: 7000 });
          }
        } finally {
          setZipUploading(false);
        }
      }

      const editedPayload: Record<string, any> = {
        ...formData,
        iframeUrl: finalIframeUrl,
        gameFileUrl: finalGameFileUrl,
      };

      // Build field-preserving payload so untouched fields on existing Firestore docs are never erased
      const safePayload = buildSafeGameUpdatePayload(editingGame, editedPayload);

      if (editingGame) {
        await updateDoc(doc(db, 'games', editingGame.id), {
          ...safePayload,
          updatedAt: serverTimestamp(),
        });

        await CatalogService.upsertCachedGame({
          id: editingGame.id,
          ...safePayload,
        }).catch(() => {});

        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Jogo atualizado no catálogo: "${safePayload.title}"`,
          details: { gameId: editingGame.id, category: safePayload.category, active: safePayload.active },
          userEmail: auth.currentUser?.email,
        });

        toast.success(`Alterações em "${safePayload.title}" salvas com sucesso!`);
      } else {
        const createdRef = await addDoc(collection(db, 'games'), {
          ...safePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await CatalogService.upsertCachedGame({
          id: createdRef.id,
          ...safePayload,
        }).catch(() => {});

        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Novo jogo cadastrado no catálogo: "${safePayload.title}"`,
          details: { gameId: createdRef.id, category: safePayload.category, active: safePayload.active },
          userEmail: auth.currentUser?.email,
        });

        toast.success(`Jogo "${safePayload.title}" cadastrado com sucesso!`);
      }

      await notifyPublicCacheSync();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error saving game:', err);
      toast.error(getFriendlyFirestoreErrorMessage(err, err?.message || 'Erro ao salvar jogo.'));
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle published / unpublished (active)
  const handleToggleActive = async (game: Game) => {
    if (!isAdmin || togglingId === game.id) return;
    setTogglingId(game.id);
    const nextActive = game.active === false;
    try {
      await updateDoc(doc(db, 'games', game.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
      await CatalogService.upsertCachedGame({ ...game, active: nextActive }).catch(() => {});
      await notifyPublicCacheSync();
      await LoggerService.log({
        category: 'database',
        level: 'info',
        message: `Publicação ${nextActive ? 'ativada' : 'desativada'}: "${game.title}"`,
        details: { gameId: game.id, active: nextActive },
        userEmail: auth.currentUser?.email,
      });
      toast.success(
        nextActive
          ? `"${game.title}" publicado no catálogo público.`
          : `"${game.title}" ocultado do catálogo público (rascunho).`
      );
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao alterar status de publicação.'));
    } finally {
      setTogglingId(null);
    }
  };

  // Toggle maintenance
  const handleToggleMaintenance = async (game: Game) => {
    if (!isAdmin || togglingId === game.id) return;
    setTogglingId(game.id);
    const nextState = !game.isUnderMaintenance;
    try {
      await updateDoc(doc(db, 'games', game.id), {
        isUnderMaintenance: nextState,
        updatedAt: serverTimestamp(),
      });
      await CatalogService.upsertCachedGame({ ...game, isUnderMaintenance: nextState }).catch(() => {});
      await notifyPublicCacheSync();
      toast.success(
        nextState
          ? `"${game.title}" colocado em manutenção.`
          : `Manutenção encerrada para "${game.title}".`
      );
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao atualizar modo de manutenção.'));
    } finally {
      setTogglingId(null);
    }
  };

  // Toggle featured
  const handleToggleFeatured = async (game: Game) => {
    if (!isAdmin || togglingId === game.id) return;
    setTogglingId(game.id);
    const nextFeatured = !game.isFeatured;
    try {
      await updateDoc(doc(db, 'games', game.id), {
        isFeatured: nextFeatured,
        updatedAt: serverTimestamp(),
      });
      await CatalogService.upsertCachedGame({ ...game, isFeatured: nextFeatured }).catch(() => {});
      await notifyPublicCacheSync();
      toast.success(
        nextFeatured
          ? `"${game.title}" marcado como destaque.`
          : `"${game.title}" removido dos destaques.`
      );
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao alterar destaque.'));
    } finally {
      setTogglingId(null);
    }
  };

  // Duplicate game (saved as unpublished draft so it never collides live before review)
  const handleDuplicateGame = async (game: Game) => {
    if (!isAdmin || duplicatingId === game.id) return;
    setDuplicatingId(game.id);
    try {
      const baseTitle = `${game.title} (Cópia)`;
      let candidateTitle = baseTitle;
      let counter = 2;
      while (findDuplicateGame(candidateTitle, games).isDuplicate && counter < 20) {
        candidateTitle = `${game.title} (Cópia ${counter})`;
        counter++;
      }

      const nextOrder =
        games.length > 0
          ? Math.max(...games.map((g) => (typeof g.order === 'number' ? g.order : 0))) + 1
          : 0;

      const copyPayload = buildSafeGameUpdatePayload(null, {
        ...game,
        title: candidateTitle,
        active: false,
        isFeatured: false,
        order: nextOrder,
      });
      delete copyPayload.createdAt;
      delete copyPayload.updatedAt;

      const createdRef = await addDoc(collection(db, 'games'), {
        ...copyPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await LoggerService.log({
        category: 'database',
        level: 'info',
        message: `Jogo duplicado como rascunho: "${candidateTitle}" (origem: ${game.id})`,
        details: { sourceGameId: game.id, newGameId: createdRef.id },
        userEmail: auth.currentUser?.email,
      });

      toast.success(`"${game.title}" duplicado como rascunho ("${candidateTitle}").`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao duplicar jogo.'));
    } finally {
      setDuplicatingId(null);
    }
  };

  // Move game display order up or down
  const handleMoveOrder = async (game: Game, direction: 'up' | 'down') => {
    if (!isAdmin || reorderingId) return;
    const index = games.findIndex((g) => g.id === game.id);
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || swapIndex < 0 || swapIndex >= games.length) return;

    const other = games[swapIndex];
    setReorderingId(game.id);

    try {
      // Assign explicit distinct orders if equal or undefined
      const currentOrder = typeof game.order === 'number' ? game.order : index;
      const otherOrder = typeof other.order === 'number' ? other.order : swapIndex;
      const nextOrderForGame = currentOrder === otherOrder ? swapIndex : otherOrder;
      const nextOrderForOther = currentOrder === otherOrder ? index : currentOrder;

      await Promise.all([
        updateDoc(doc(db, 'games', game.id), { order: nextOrderForGame, updatedAt: serverTimestamp() }),
        updateDoc(doc(db, 'games', other.id), { order: nextOrderForOther, updatedAt: serverTimestamp() }),
      ]);

      await notifyPublicCacheSync();
      toast.success(`Ordem de exibição de "${game.title}" atualizada.`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao alterar ordem de exibição.'));
    } finally {
      setReorderingId(null);
    }
  };

  // Confirmed Permanent Deletion with Exclusive Storage Cleanup
  const confirmDeleteGame = async () => {
    if (!gameToDelete || deleteLockRef.current || isDeleting) return;
    if (!isAdmin) {
      toast.error('Somente administradores autorizados podem excluir jogos.');
      return;
    }

    deleteLockRef.current = true;
    setIsDeleting(true);
    const target = gameToDelete;

    try {
      // 1. Collect all URLs still used by OTHER games and banners before deleting
      const otherUsedUrls: string[] = [];
      for (const other of games) {
        if (other.id === target.id) continue;
        otherUsedUrls.push(...extractGameAssetUrls(other));
      }
      for (const b of banners) {
        if (b?.imageUrl) otherUsedUrls.push(String(b.imageUrl));
      }

      // 2. Delete Firestore game document
      await deleteDoc(doc(db, 'games', target.id));

      // 3. Delete related game_stats (non-fatal)
      await deleteDoc(doc(db, 'game_stats', target.id)).catch(() => {});

      // 4. Delete ONLY exclusive Firebase Storage files (never touching shared files)
      const candidateUrls = extractGameAssetUrls(target);
      const storageSummary = await deleteExclusiveGameStorageFiles(candidateUrls, otherUsedUrls);

      // 5. Notify backend to clean extracted web package if hosted via publisher API
      const slug = sanitizeSlug(target.title || target.id);
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      if (token && target.iframeUrl && target.iframeUrl.startsWith('/games/')) {
        await fetch(buildPublisherApiUrl(`/api/games/${encodeURIComponent(slug)}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }

      // 6. Audit log & public cache sync
      await LoggerService.log({
        category: 'database',
        level: 'warn',
        message: `Jogo excluído permanentemente: "${target.title}"`,
        details: {
          gameId: target.id,
          deletedStorageFiles: storageSummary.deletedPaths,
          preservedSharedFiles: storageSummary.skippedSharedPaths,
        },
        userEmail: auth.currentUser?.email,
      });

      await CatalogService.removeCachedGame(target.id).catch(() => {});
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});

      setGameToDelete(null);

      const storageNote =
        storageSummary.skippedSharedPaths.length > 0
          ? ` (${storageSummary.skippedSharedPaths.length} arquivo(s) compartilhado(s) preservado(s))`
          : storageSummary.deletedPaths.length > 0
          ? ` (${storageSummary.deletedPaths.length} arquivo(s) exclusivo(s) removido(s) do Storage)`
          : '';

      toast.success('Jogo excluído com sucesso!');
    } catch (err: any) {
      console.error('Error deleting game:', buildFirestoreErrorInfo(err, OperationType.DELETE, `games/${target.id}`));
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao excluir jogo do banco de dados.'));
    } finally {
      deleteLockRef.current = false;
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-3" />
        <p className="text-xs font-bold uppercase tracking-widest">Carregando catálogo de jogos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-blue-600/15 border-blue-500/50 shadow-lg shadow-blue-950/40'
              : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-700'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total de Jogos
          </span>
          <div className="mt-1 text-2xl font-black text-white tabular-nums">{metrics.total}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('published')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'published'
              ? 'bg-emerald-500/15 border-emerald-500/50'
              : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-700'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Publicados
          </span>
          <div className="mt-1 text-2xl font-black text-white tabular-nums">{metrics.published}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('unpublished')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'unpublished'
              ? 'bg-slate-700/30 border-slate-500/60'
              : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-700'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Não Publicados
          </span>
          <div className="mt-1 text-2xl font-black text-slate-200 tabular-nums">{metrics.unpublished}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('maintenance')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'maintenance'
              ? 'bg-amber-500/15 border-amber-500/50'
              : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-700'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Manutenção
          </span>
          <div className="mt-1 text-2xl font-black text-amber-300 tabular-nums">{metrics.maintenance}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('incomplete')}
          className={`col-span-2 sm:col-span-1 text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === 'incomplete'
              ? 'bg-rose-500/15 border-rose-500/50'
              : 'bg-[#0b1326] border-slate-800/90 hover:border-slate-700'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
            Incompletos
          </span>
          <div className="mt-1 text-2xl font-black text-rose-300 tabular-nums">{metrics.incomplete}</div>
        </button>
      </div>

      {/* Incomplete Warning Strip */}
      {metrics.incomplete > 0 && statusFilter !== 'incomplete' && (
        <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs sm:text-sm text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>{metrics.incomplete}</strong>{' '}
              {metrics.incomplete === 1 ? 'jogo está' : 'jogos estão'} sem imagem de capa ou com informações incompletas no catálogo.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('incomplete')}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            Revisar Incompletos
          </button>
        </div>
      )}

      {/* Search, Filters, Sort & Action Bar */}
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar jogo por nome, categoria ou ID..."
              className="w-full bg-[#060b18] border border-slate-700/80 focus:border-cyan-500/70 rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white cursor-pointer"
                aria-label="Limpar pesquisa"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Primary CTA & View Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex bg-[#060b18] border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Visualização em Tabela"
                aria-label="Visualização em Tabela"
              >
                <ListIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Visualização em Cards"
                aria-label="Visualização em Cards"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="flex-1 lg:flex-initial bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Novo Jogo</span>
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="flex items-center gap-2 bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2">
            <Filter className="w-4 h-4 text-cyan-400 shrink-0" />
            <label htmlFor="filter-cat" className="text-[11px] font-bold uppercase text-slate-400 shrink-0">
              Categoria:
            </label>
            <select
              id="filter-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#0b1326]">Todas as categorias</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat} className="bg-[#0b1326]">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2">
            <Eye className="w-4 h-4 text-blue-400 shrink-0" />
            <label htmlFor="filter-status" className="text-[11px] font-bold uppercase text-slate-400 shrink-0">
              Status:
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#0b1326]">Todos ({metrics.total})</option>
              <option value="published" className="bg-[#0b1326]">Publicados ({metrics.published})</option>
              <option value="unpublished" className="bg-[#0b1326]">Não publicados ({metrics.unpublished})</option>
              <option value="featured" className="bg-[#0b1326]">Em destaque ({metrics.featured})</option>
              <option value="maintenance" className="bg-[#0b1326]">Em manutenção ({metrics.maintenance})</option>
              <option value="incomplete" className="bg-[#0b1326]">Incompletos / Sem capa ({metrics.incomplete})</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-[#060b18] border border-slate-800 rounded-xl px-3 py-2">
            <ArrowUpDown className="w-4 h-4 text-cyan-400 shrink-0" />
            <label htmlFor="sort-games" className="text-[11px] font-bold uppercase text-slate-400 shrink-0">
              Ordenar:
            </label>
            <select
              id="sort-games"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="order_asc" className="bg-[#0b1326]">Ordem de Exibição</option>
              <option value="alpha_asc" className="bg-[#0b1326]">Alfabética (A → Z)</option>
              <option value="alpha_desc" className="bg-[#0b1326]">Alfabética (Z → A)</option>
              <option value="newest" className="bg-[#0b1326]">Mais recentes primeiro</option>
              <option value="oldest" className="bg-[#0b1326]">Mais antigos primeiro</option>
            </select>
          </div>
        </div>

        {(searchTerm || categoryFilter !== 'all' || statusFilter !== 'all') && (
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/70">
            <span>
              Exibindo <strong className="text-white tabular-nums">{filteredGames.length}</strong> de{' '}
              <strong className="text-white tabular-nums">{games.length}</strong> jogos
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredGames.length === 0 ? (
        <div className="bg-[#0b1326] border border-slate-800 border-dashed rounded-3xl py-16 px-6 text-center space-y-3">
          <Gamepad2 className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-base font-bold text-white">Nenhum jogo encontrado</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Ajuste os filtros de busca ou cadastre um novo jogo para exibi-lo no catálogo da Cobra Games JR.
          </p>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Jogo</span>
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* DESKTOP TABLE VIEW (with horizontal scroll fallback for smaller viewports) */
        <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl overflow-hidden shadow-xl shadow-black/30">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#070d1c] border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 pl-5 pr-3 w-16">Ordem</th>
                  <th className="py-3.5 px-3">Jogo & Capa</th>
                  <th className="py-3.5 px-3">Categoria</th>
                  <th className="py-3.5 px-3">Cadastro</th>
                  <th className="py-3.5 px-3">Publicação</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredGames.map((game) => {
                  const completeness = analyzeGameCompleteness(game);
                  const isPublished = game.active !== false;
                  const globalIdx = games.findIndex((g) => g.id === game.id);
                  const isBusy =
                    togglingId === game.id ||
                    reorderingId === game.id ||
                    duplicatingId === game.id;

                  return (
                    <tr
                      key={game.id}
                      className="hover:bg-blue-950/25 transition-colors group"
                    >
                      {/* Display Order Reorder Controls */}
                      <td className="py-3.5 pl-5 pr-3 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-slate-300 w-5 text-center tabular-nums">
                            {typeof game.order === 'number' ? game.order : globalIdx}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              disabled={globalIdx <= 0 || Boolean(reorderingId)}
                              onClick={() => handleMoveOrder(game, 'up')}
                              className="p-0.5 rounded text-slate-500 hover:text-cyan-400 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                              title="Subir na ordem de exibição"
                              aria-label={`Subir ${game.title}`}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={globalIdx >= games.length - 1 || Boolean(reorderingId)}
                              onClick={() => handleMoveOrder(game, 'down')}
                              className="p-0.5 rounded text-slate-500 hover:text-cyan-400 hover:bg-slate-800 disabled:opacity-25 cursor-pointer"
                              title="Descer na ordem de exibição"
                              aria-label={`Descer ${game.title}`}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Cover + Name + Completeness Diagnostics */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="flex items-center gap-3.5 min-w-[240px]">
                          <label
                            className="relative w-20 h-12 rounded-xl overflow-hidden bg-[#060b18] border border-slate-700/80 shrink-0 cursor-pointer group/thumb block"
                            title="Clique para trocar rapidamente a imagem de capa"
                          >
                            {game.image && !brokenImages[game.id] ? (
                              <img
                                src={game.image}
                                alt={game.title}
                                onError={() => setBrokenImages((prev) => ({ ...prev, [game.id]: true }))}
                                className="w-full h-full object-cover group-hover/thumb:opacity-40 transition-opacity"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-600">
                                <ImageIcon className="w-5 h-5" />
                              </div>
                            )}
                            <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 bg-black/50 transition-opacity">
                              <UploadCloud className="w-4 h-4 text-cyan-300" />
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                handleQuickCoverUpload(game, f);
                              }}
                            />
                          </label>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white truncate max-w-[220px]">
                                {game.title}
                              </span>
                              {game.isFeatured && (
                                <Star
                                  className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0"
                                  aria-label="Jogo em destaque"
                                />
                              )}
                              {game.isUnderMaintenance && (
                                <Wrench
                                  className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                  aria-label="Em manutenção"
                                />
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px] text-slate-400">
                              <span className="font-mono text-slate-500">v{game.version || '1.0'}</span>
                              {game.iframeUrl && (
                                <span className="inline-flex items-center gap-1 text-cyan-400">
                                  <Globe className="w-3 h-3" /> Web
                                </span>
                              )}
                              {game.playStoreUrl && (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <Smartphone className="w-3 h-3" /> Play Store
                                </span>
                              )}
                            </div>

                            {!completeness.isComplete && (
                              <div className="mt-1 flex items-center gap-1 text-[11px] text-rose-400 font-medium">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[260px]">
                                  {completeness.issues.map((i) => i.label).join(' · ')}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <span className="text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-lg">
                          {game.category || 'Sem categoria'}
                        </span>
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          <span>{formatGameDate(game.createdAt)}</span>
                        </div>
                      </td>

                      {/* Publication Status + Inline Toggle */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(game)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                              isPublished
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                            }`}
                            title={isPublished ? 'Clique para ocultar do site público' : 'Clique para publicar no site público'}
                          >
                            {togglingId === game.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isPublished ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                            <span>{isPublished ? 'Publicado' : 'Não publicado'}</span>
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewGame(game)}
                            className="p-2 rounded-xl bg-slate-800/80 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                            title="Visualizar como visitante"
                            aria-label={`Visualizar ${game.title}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenModal(game)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                            title={`Editar ${game.title}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            disabled={duplicatingId === game.id}
                            onClick={() => handleDuplicateGame(game)}
                            className="p-2 rounded-xl bg-slate-800/80 hover:bg-indigo-500/20 text-slate-300 hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-40"
                            title="Duplicar cadastro"
                            aria-label={`Duplicar ${game.title}`}
                          >
                            {duplicatingId === game.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleMaintenance(game)}
                            disabled={isBusy}
                            className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${
                              game.isUnderMaintenance
                                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                                : 'bg-slate-800/80 text-slate-400 hover:text-amber-300 hover:bg-amber-500/15'
                            }`}
                            title={game.isUnderMaintenance ? 'Desativar manutenção' : 'Colocar em manutenção'}
                            aria-label={`Manutenção ${game.title}`}
                          >
                            <Wrench className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setGameToDelete(game)}
                            className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                            title={`Excluir ${game.title}`}
                            aria-label={`Excluir ${game.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* RESPONSIVE CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredGames.map((game) => {
            const completeness = analyzeGameCompleteness(game);
            const isPublished = game.active !== false;
            const globalIdx = games.findIndex((g) => g.id === game.id);

            return (
              <div
                key={game.id}
                className="bg-[#0b1326] border border-slate-800/90 hover:border-blue-500/40 rounded-3xl overflow-hidden flex flex-col transition-all shadow-lg shadow-black/25"
              >
                {/* Cover Area */}
                <div className="relative aspect-[16/9] bg-[#060b18] overflow-hidden">
                  <label className="block w-full h-full cursor-pointer group/cardcover">
                    {game.image && !brokenImages[game.id] ? (
                      <img
                        src={game.image}
                        alt={game.title}
                        onError={() => setBrokenImages((prev) => ({ ...prev, [game.id]: true }))}
                        className="w-full h-full object-cover group-hover/cardcover:scale-105 group-hover/cardcover:opacity-60 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 gap-2">
                        <ImageIcon className="w-10 h-10" />
                        <span className="text-[11px] font-semibold">Sem imagem de capa</span>
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/cardcover:opacity-100 bg-black/50 transition-opacity">
                      <span className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5">
                        <UploadCloud className="w-4 h-4" />
                        Trocar Capa
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleQuickCoverUpload(game, f);
                      }}
                    />
                  </label>

                  {/* Top overlay status */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase backdrop-blur-md border ${
                        isPublished
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : 'bg-slate-900/85 text-slate-300 border-slate-600/50'
                      }`}
                    >
                      {isPublished ? 'Publicado' : 'Não publicado'}
                    </span>
                    {game.isUnderMaintenance && (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-amber-500/25 text-amber-200 border border-amber-400/40 backdrop-blur-md">
                        Manutenção
                      </span>
                    )}
                  </div>

                  {/* Order badge */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/70 backdrop-blur-md border border-slate-700/70 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-200">
                    <span>#{typeof game.order === 'number' ? game.order : globalIdx}</span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-base text-white leading-snug line-clamp-1">
                        {game.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(game)}
                        className="p-1 text-slate-500 hover:text-amber-400 cursor-pointer shrink-0"
                        title={game.isFeatured ? 'Remover destaque' : 'Marcar como destaque'}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            game.isFeatured ? 'text-amber-400 fill-amber-400' : ''
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-blue-300">{game.category || 'Sem categoria'}</span>
                      <span className="tabular-nums text-[11px] text-slate-500">
                        {formatGameDate(game.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[2rem]">
                      {game.description || 'Nenhuma descrição informada.'}
                    </p>

                    {!completeness.isComplete && (
                      <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-300 flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>{completeness.issues.map((i) => i.label).join(' · ')}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={togglingId === game.id}
                        onClick={() => handleToggleActive(game)}
                        className={`text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          isPublished ? 'text-emerald-400 hover:text-emerald-300' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{isPublished ? 'Desativar' : 'Publicar'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={globalIdx <= 0 || Boolean(reorderingId)}
                          onClick={() => handleMoveOrder(game, 'up')}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover para cima"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={globalIdx >= games.length - 1 || Boolean(reorderingId)}
                          onClick={() => handleMoveOrder(game, 'down')}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover para baixo"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewGame(game)}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-cyan-500/20 text-slate-200 hover:text-cyan-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        title="Visualizar"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenModal(game)}
                        className="col-span-2 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGameToDelete(game)}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 text-xs font-bold flex items-center justify-center cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* REFORMULATED EDIT / CREATE GAME MODAL                                 */}
      {/* ===================================================================== */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-modal-title"
        >
          <div
            className="absolute inset-0 bg-[#020612]/85 backdrop-blur-md"
            onClick={() => {
              if (!isSaving && !zipUploading) setIsModalOpen(false);
            }}
          />

          <div className="relative w-full max-w-4xl bg-[#0a1224] border border-slate-700/80 rounded-3xl shadow-2xl shadow-black/70 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-800 bg-gradient-to-r from-[#0d1933] to-[#0a1224] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-600/30 shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 id="game-modal-title" className="text-lg sm:text-xl font-black text-white truncate">
                    {editingGame ? `Editar Jogo: ${editingGame.title}` : 'Cadastrar Novo Jogo'}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    {editingGame
                      ? 'Alterações preservam automaticamente campos não modificados e sincronizam com o site.'
                      : 'Preencha os detalhes, capa e links para adicionar ao catálogo Cobra Games JR.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSaving || zipUploading}
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Section Tabs */}
            <div className="px-6 pt-3 pb-0 border-b border-slate-800 bg-[#070d1c] flex items-center gap-1 overflow-x-auto shrink-0">
              {(
                [
                  { id: 'info', label: 'Informações', icon: Info, hasErr: Boolean(formErrors.title || formErrors.category || formErrors.description) },
                  { id: 'media', label: 'Capa & Imagens', icon: ImageIcon, hasErr: Boolean(formErrors.image || formErrors.bannerUrl || formErrors.icon) },
                  { id: 'links', label: 'Links & Arquivo', icon: Link2, hasErr: Boolean(formErrors.iframeUrl || formErrors.playStoreUrl || formErrors.appStoreUrl || formErrors.gameFileUrl) },
                  { id: 'publish', label: 'Publicação & SEO', icon: Sparkles, hasErr: false },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    modalTab === tab.id
                      ? 'border-cyan-400 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.hasErr && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" title="Campo requer atenção" />
                  )}
                </button>
              ))}
            </div>

            {/* Form Body */}
            <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Validation summary banner if errors exist */}
                {Object.keys(formErrors).length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-rose-300">Corrija os seguintes campos antes de salvar:</p>
                      <ul className="mt-1 list-disc list-inside space-y-0.5">
                        {Object.values(formErrors).map((msg, i) => (
                          <li key={i}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* TAB 1: BASIC INFO */}
                {modalTab === 'info' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Nome do Jogo *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={150}
                        value={formData.title || ''}
                        onChange={(e) => {
                          setFormData({ ...formData, title: e.target.value });
                          if (formErrors.title) setFormErrors((p) => { const n = { ...p }; delete n.title; return n; });
                        }}
                        placeholder="Ex: Cobra Pro Max"
                        className={`w-full bg-[#060b18] border rounded-xl px-4 py-3 text-sm text-white focus:outline-none ${
                          formErrors.title ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      {formErrors.title && <p className="text-xs text-rose-400">{formErrors.title}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Categoria *
                        </label>
                        <button
                          type="button"
                          onClick={() => setCustomCategoryMode((prev) => !prev)}
                          className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                        >
                          {customCategoryMode ? 'Escolher da lista' : '+ Nova categoria'}
                        </button>
                      </div>
                      {customCategoryMode ? (
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={formData.category || ''}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          placeholder="Digite o nome da categoria..."
                          className="w-full bg-[#060b18] border border-cyan-500/60 rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                        />
                      ) : (
                        <select
                          value={formData.category || ''}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white focus:outline-none cursor-pointer"
                        >
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat} className="bg-[#0b1326]">
                              {cat}
                            </option>
                          ))}
                        </select>
                      )}
                      {formErrors.category && <p className="text-xs text-rose-400">{formErrors.category}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Destaque / Subtítulo (Stats)
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={formData.stats || ''}
                        onChange={(e) => setFormData({ ...formData, stats: e.target.value })}
                        placeholder="Ex: Mais de 100 mil jogadores"
                        className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Descrição Completa
                      </label>
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={formData.description || ''}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Descreva a jogabilidade, objetivos, controles e diferenciais do jogo..."
                        className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white focus:outline-none resize-y"
                      />
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Mínimo recomendado: 30 caracteres para bom ranqueamento SEO.</span>
                        <span className="tabular-nums">{(formData.description || '').length}/2000</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Versão Atual
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={formData.version || ''}
                        onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                        placeholder="Ex: 1.2.0"
                        className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Ordem de Exibição no Catálogo
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formData.order ?? 0}
                        onChange={(e) => setFormData({ ...formData, order: Math.max(0, parseInt(e.target.value || '0', 10) || 0) })}
                        className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* TAB 2: MEDIA (COVER, BANNER, ICON) */}
                {modalTab === 'media' && (
                  <div className="space-y-6">
                    {/* Cover Image */}
                    <div className="p-5 rounded-2xl bg-[#060b18] border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-white">Imagem de Capa Principal</h4>
                          <p className="text-xs text-slate-400">Exibida nos cards do catálogo e na página do jogo (proporção 16:9 recomendada).</p>
                        </div>
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-bold cursor-pointer shrink-0">
                          {uploadingField === 'image' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                          <span>{uploadingField === 'image' ? 'Enviando...' : 'Substituir Capa'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              handleModalImageUpload('image', f);
                            }}
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={formData.image || ''}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        placeholder="https://... ou /assets/..."
                        className={`w-full bg-[#0b1326] border rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none ${
                          formErrors.image ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      {formErrors.image && <p className="text-xs text-rose-400">{formErrors.image}</p>}

                      {formData.image && (
                        <div className="relative w-full max-w-md aspect-[16/9] rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                          <img src={formData.image} alt="Prévia da capa" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, image: '' })}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                            title="Remover imagem de capa"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Game Banner */}
                    <div className="p-5 rounded-2xl bg-[#060b18] border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-white">Banner do Jogo (Opcional)</h4>
                          <p className="text-xs text-slate-400">Imagem widescreen para destaque editorial ou cabeçalho do jogo.</p>
                        </div>
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold cursor-pointer shrink-0">
                          {uploadingField === 'bannerUrl' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                          <span>{uploadingField === 'bannerUrl' ? 'Enviando...' : 'Enviar Banner'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              handleModalImageUpload('bannerUrl', f);
                            }}
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={formData.bannerUrl || ''}
                        onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                        placeholder="URL do banner do jogo..."
                        className={`w-full bg-[#0b1326] border rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none ${
                          formErrors.bannerUrl ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                        }`}
                      />
                      {formErrors.bannerUrl && <p className="text-xs text-rose-400">{formErrors.bannerUrl}</p>}

                      {formData.bannerUrl && (
                        <div className="relative w-full aspect-[21/7] rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                          <img src={formData.bannerUrl} alt="Prévia do banner" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, bannerUrl: '' })}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                            title="Remover banner"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Square Icon */}
                    <div className="p-5 rounded-2xl bg-[#060b18] border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-white">Ícone Quadrado (Opcional)</h4>
                          <p className="text-xs text-slate-400">Usado em miniaturas compactas, listagens e apps móveis.</p>
                        </div>
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer shrink-0">
                          {uploadingField === 'icon' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                          <span>{uploadingField === 'icon' ? 'Enviando...' : 'Enviar Ícone'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              handleModalImageUpload('icon', f);
                            }}
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-3">
                        {formData.icon && (
                          <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-700 shrink-0 bg-slate-900">
                            <img src={formData.icon} alt="Ícone" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <input
                          type="text"
                          value={formData.icon || ''}
                          onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                          placeholder="URL do ícone..."
                          className="flex-1 bg-[#0b1326] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none"
                        />
                        {formData.icon && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, icon: '' })}
                            className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Remover ícone"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: LINKS & GAME FILE (.ZIP) */}
                {modalTab === 'links' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Endereço do Jogo Online (HTML5 / Iframe URL)
                        </label>
                        <input
                          type="text"
                          maxLength={1000}
                          value={formData.iframeUrl || ''}
                          onChange={(e) => setFormData({ ...formData, iframeUrl: e.target.value })}
                          placeholder="Ex: /cobra-pro-max.html ou https://..."
                          className={`w-full bg-[#060b18] border rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none ${
                            formErrors.iframeUrl ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                          }`}
                        />
                        {formErrors.iframeUrl && <p className="text-xs text-rose-400">{formErrors.iframeUrl}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Modo de Exibição do Player
                        </label>
                        <select
                          value={normalizeAdminDisplayMode(formData.displayMode)}
                          onChange={(e) => setFormData({ ...formData, displayMode: e.target.value as GameDisplayMode })}
                          className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                        >
                          {GAME_DISPLAY_PRESETS.map((preset) => (
                            <option key={preset.value} value={preset.value} className="bg-[#0b1326]">
                              {preset.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Arquivo do Jogo (Caminho / URL)
                        </label>
                        <input
                          type="text"
                          maxLength={1000}
                          value={formData.gameFileUrl || ''}
                          onChange={(e) => setFormData({ ...formData, gameFileUrl: e.target.value })}
                          placeholder="Ex: games/meu-jogo.zip ou link direto"
                          className={`w-full bg-[#060b18] border rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none ${
                            formErrors.gameFileUrl ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                          }`}
                        />
                        {formErrors.gameFileUrl && <p className="text-xs text-rose-400">{formErrors.gameFileUrl}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Link da Google Play Store (Android)
                        </label>
                        <input
                          type="url"
                          maxLength={500}
                          value={formData.playStoreUrl || ''}
                          onChange={(e) => setFormData({ ...formData, playStoreUrl: e.target.value })}
                          placeholder="https://play.google.com/store/apps/details?id=..."
                          className={`w-full bg-[#060b18] border rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none ${
                            formErrors.playStoreUrl ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                          }`}
                        />
                        {formErrors.playStoreUrl && <p className="text-xs text-rose-400">{formErrors.playStoreUrl}</p>}
                        {formWarnings.playStoreUrl && <p className="text-xs text-amber-400">{formWarnings.playStoreUrl}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Link da Apple App Store (iOS)
                        </label>
                        <input
                          type="url"
                          maxLength={500}
                          value={formData.appStoreUrl || ''}
                          onChange={(e) => setFormData({ ...formData, appStoreUrl: e.target.value })}
                          placeholder="https://apps.apple.com/..."
                          className={`w-full bg-[#060b18] border rounded-xl px-4 py-3 text-xs font-mono text-white focus:outline-none ${
                            formErrors.appStoreUrl ? 'border-rose-500' : 'border-slate-700 focus:border-cyan-500'
                          }`}
                        />
                        {formErrors.appStoreUrl && <p className="text-xs text-rose-400">{formErrors.appStoreUrl}</p>}
                        {formWarnings.appStoreUrl && <p className="text-xs text-amber-400">{formWarnings.appStoreUrl}</p>}
                      </div>
                    </div>

                    {/* ZIP Game Package Uploader */}
                    <div className="p-5 rounded-2xl bg-[#060b18] border border-slate-800 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-blue-600/15 border border-blue-500/30 text-cyan-400">
                            <Archive className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white">Enviar Pacote de Jogo HTML5 (.ZIP)</h4>
                            <p className="text-xs text-slate-400">
                              Inspeciona automaticamente a estrutura do ZIP e envia ao Firebase Storage / servidor ao salvar.
                            </p>
                          </div>
                        </div>
                        {storageStatus && (
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                              storageStatus.available
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {storageStatus.available ? 'Storage Pronto' : 'Fallback Ativo'}
                          </span>
                        )}
                      </div>

                      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-cyan-500/60 rounded-2xl p-5 text-center cursor-pointer transition-colors bg-[#0b1326]/50">
                        <UploadCloud className="w-7 h-7 text-cyan-400 mb-2" />
                        <span className="text-xs font-bold text-white">
                          {selectedZip ? selectedZip.name : 'Clique para selecionar um arquivo .ZIP do jogo'}
                        </span>
                        <span className="text-[11px] text-slate-400 mt-1">
                          {selectedZip
                            ? `${formatFileSize(selectedZip.size)} — pronto para envio ao salvar`
                            : 'Suporte para pacotes HTML5 (com index.html) até 500 MB'}
                        </span>
                        <input
                          type="file"
                          accept=".zip,application/zip"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            handleZipSelect(f);
                          }}
                        />
                      </label>

                      {zipInspecting && (
                        <div className="flex items-center gap-2 text-xs text-cyan-300">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Inspecionando diretório interno do pacote ZIP...</span>
                        </div>
                      )}

                      {zipError && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{zipError}</span>
                        </div>
                      )}

                      {zipVerification && zipVerification.isApto && (
                        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>
                              <strong>{zipVerification.projectTypeLabel}</strong> · {zipVerification.totalFiles} arquivos verificados
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedZip(null);
                              setZipVerification(null);
                            }}
                            className="text-slate-400 hover:text-white text-[11px] font-bold cursor-pointer"
                          >
                            Remover
                          </button>
                        </div>
                      )}

                      {uploadProgress && zipUploading && (
                        <div className="space-y-2 p-4 rounded-xl bg-[#0b1326] border border-cyan-500/30">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-cyan-300">
                              {uploadProgress.phase ||
                                (uploadProgress.stage === 'processing'
                                  ? 'Processando e extraindo arquivos...'
                                  : uploadProgress.stage === 'done'
                                  ? 'Concluído com sucesso!'
                                  : 'Enviando pacote...')}
                            </span>
                            <span className="font-mono font-bold text-white tabular-nums">
                              {uploadProgress.percent}%
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-200"
                              style={{ width: `${Math.min(100, Math.max(0, uploadProgress.percent))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: PUBLISHING, MAINTENANCE & SEO PREVIEW */}
                {modalTab === 'publish' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Publish toggle card */}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, active: formData.active === false })}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          formData.active !== false
                            ? 'bg-emerald-500/15 border-emerald-500/40'
                            : 'bg-[#060b18] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black uppercase text-white">Publicação</span>
                          {formData.active !== false ? (
                            <Eye className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                        <div className={`text-sm font-bold ${formData.active !== false ? 'text-emerald-300' : 'text-slate-400'}`}>
                          {formData.active !== false ? 'Publicado no site' : 'Oculto (Rascunho)'}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Define se o jogo aparece no catálogo público.
                        </p>
                      </button>

                      {/* Featured toggle card */}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, isFeatured: !formData.isFeatured })}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          formData.isFeatured
                            ? 'bg-blue-600/15 border-blue-500/40'
                            : 'bg-[#060b18] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black uppercase text-white">Destaque</span>
                          <Star
                            className={`w-4 h-4 ${
                              formData.isFeatured ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                            }`}
                          />
                        </div>
                        <div className={`text-sm font-bold ${formData.isFeatured ? 'text-blue-300' : 'text-slate-400'}`}>
                          {formData.isFeatured ? 'Em Destaque' : 'Padrão'}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Prioriza o jogo nas vitrines da página inicial.
                        </p>
                      </button>

                      {/* Maintenance toggle card */}
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, isUnderMaintenance: !formData.isUnderMaintenance })
                        }
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          formData.isUnderMaintenance
                            ? 'bg-amber-500/15 border-amber-500/40'
                            : 'bg-[#060b18] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black uppercase text-white">Manutenção</span>
                          <Wrench
                            className={`w-4 h-4 ${
                              formData.isUnderMaintenance ? 'text-amber-400' : 'text-slate-500'
                            }`}
                          />
                        </div>
                        <div className={`text-sm font-bold ${formData.isUnderMaintenance ? 'text-amber-300' : 'text-slate-400'}`}>
                          {formData.isUnderMaintenance ? 'Modo Manutenção' : 'Operacional'}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Exibe aviso de manutenção aos visitantes.
                        </p>
                      </button>
                    </div>

                    {formData.isUnderMaintenance && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-amber-300">
                          Mensagem de Manutenção para Visitantes
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          value={formData.maintenanceMessage || ''}
                          onChange={(e) => setFormData({ ...formData, maintenanceMessage: e.target.value })}
                          placeholder="Ex: Estamos atualizando os servidores deste jogo. Voltamos em breve!"
                          className="w-full bg-[#060b18] border border-amber-500/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Live Google / SEO Preview */}
                    <div className="p-5 rounded-2xl bg-[#060b18] border border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                        Prévia nos Buscadores (cobragamesjr.com.br)
                      </div>
                      <div className="text-xs text-slate-400 font-mono truncate">
                        https://www.cobragamesjr.com.br/jogo/{sanitizeSlug(formData.title || 'novo-jogo')}
                      </div>
                      <div className="text-base font-bold text-blue-400 truncate">
                        {formData.title ? `Jogue ${formData.title} Grátis Online | Cobra Games Jr` : 'Nome do Jogo | Cobra Games Jr'}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">
                        {formData.description ||
                          `Jogue ${formData.title || 'este título'} grátis no navegador ou celular na categoria ${formData.category || 'Jogos'}.`}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-800 bg-[#070d1c] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Sincronização imediata com o catálogo público após salvar.</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isSaving || zipUploading}
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 font-bold text-sm transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || zipUploading || uploadingField !== null}
                    className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
                  >
                    {isSaving || zipUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{zipUploading ? 'Enviando pacote...' : 'Salvando...'}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{editingGame ? 'Salvar Alterações' : 'Cadastrar Jogo'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* REFORMULATED DELETE CONFIRMATION MODAL (WITH SHARED-ASSET PROTECTION) */}
      {/* ===================================================================== */}
      {gameToDelete && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-game-modal-title"
        >
          <div
            className="absolute inset-0 bg-[#020612]/90 backdrop-blur-md"
            onClick={() => {
              if (!isDeleting) setGameToDelete(null);
            }}
          />

          <div className="relative w-full max-w-lg bg-[#0b1326] border border-rose-500/40 rounded-3xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-800 bg-rose-500/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-400">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="delete-game-modal-title" className="text-lg font-black text-white">
                    Confirmar Exclusão do Jogo
                  </h3>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                    Operação Permanente e Irreversível
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setGameToDelete(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white disabled:opacity-40 cursor-pointer"
                aria-label="Fechar confirmação"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body with Game Cover & Name */}
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#060b18] border border-slate-800">
                <div className="w-24 h-16 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0">
                  {gameToDelete.image ? (
                    <img
                      src={gameToDelete.image}
                      alt={gameToDelete.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Gamepad2 className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-black text-base text-white truncate">{gameToDelete.title}</div>
                  <div className="text-xs text-blue-300 font-semibold mt-0.5">{gameToDelete.category}</div>
                  <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">ID: {gameToDelete.id}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200 leading-relaxed font-semibold">
                Tem certeza de que deseja excluir este jogo? Essa ação removerá permanentemente o cadastro do catálogo.
              </div>

              {/* Firebase Storage Shared-Asset Verification Summary */}
              {deleteStorageAnalysis &&
                (deleteStorageAnalysis.exclusive.length > 0 || deleteStorageAnalysis.shared.length > 0) && (
                  <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-2.5 text-xs">
                    <div className="font-bold text-slate-200 flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-cyan-400" />
                      <span>Verificação de Arquivos no Firebase Storage</span>
                    </div>
                    {deleteStorageAnalysis.exclusive.length > 0 && (
                      <div className="text-slate-300">
                        <span className="text-rose-400 font-semibold">
                          {deleteStorageAnalysis.exclusive.length} arquivo(s) exclusivo(s) será(ão) removido(s):
                        </span>
                        <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-400">
                          {deleteStorageAnalysis.exclusive.map((item) => (
                            <li key={item.path} className="truncate">• {item.path}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {deleteStorageAnalysis.shared.length > 0 && (
                      <div className="text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-2.5">
                        <strong>Proteção ativa:</strong> {deleteStorageAnalysis.shared.length} arquivo(s) compartilhado(s) com outros jogos ou banners será(ão) preservado(s) automaticamente.
                      </div>
                    )}
                  </div>
                )}

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setGameToDelete(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 font-bold text-sm transition-colors cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDeleteGame}
                  className="flex-1 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-900/40 transition-all cursor-pointer"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Excluindo...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>SIM, EXCLUIR</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISITOR PREVIEW MODAL                                                 */}
      {/* ===================================================================== */}
      {previewGame && (
        <div
          className="fixed inset-0 z-[105] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-game-modal-title"
        >
          <div
            className="absolute inset-0 bg-[#020612]/85 backdrop-blur-md"
            onClick={() => setPreviewGame(null)}
          />

          <div className="relative w-full max-w-xl bg-[#0b1326] border border-cyan-500/30 rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Eye className="w-5 h-5 text-cyan-400" />
                <h3 id="preview-game-modal-title" className="text-base font-black text-white">
                  Visualização do Visitante
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewGame(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white cursor-pointer"
                aria-label="Fechar visualização"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {previewGame.active === false && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Este jogo está marcado como <strong>Não publicado</strong> e atualmente não aparece para os visitantes.</span>
                </div>
              )}

              {/* Simulated Public Game Card */}
              <div className="rounded-2xl overflow-hidden bg-[#060b18] border border-slate-700/80 shadow-xl">
                <div className="relative aspect-[16/9] bg-slate-900">
                  {previewGame.image ? (
                    <img
                      src={previewGame.image}
                      alt={previewGame.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Gamepad2 className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060b18] via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                        {previewGame.category}
                      </span>
                      <h4 className="text-xl font-black text-white">{previewGame.title}</h4>
                    </div>
                    {previewGame.version && (
                      <span className="text-[11px] font-mono text-slate-300 bg-black/60 px-2 py-0.5 rounded-md">
                        v{previewGame.version}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {previewGame.isUnderMaintenance && (
                    <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{previewGame.maintenanceMessage || 'Este jogo está temporariamente em manutenção.'}</span>
                    </div>
                  )}

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {previewGame.description || 'Sem descrição cadastrada.'}
                  </p>

                  {previewGame.stats && (
                    <div className="text-xs font-semibold text-cyan-400">{previewGame.stats}</div>
                  )}

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {previewGame.iframeUrl && (
                      <a
                        href={getGameCanonicalPath(previewGame)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-black"
                      >
                        <Gamepad2 className="w-4 h-4" />
                        <span>Abrir Página Pública</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {previewGame.playStoreUrl && (
                      <a
                        href={previewGame.playStoreUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Google Play</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-400 bg-[#060b18] border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="truncate">
                  {buildAbsoluteUrl(getGameFriendlyPath(previewGame))}
                </span>
                <a
                  href={getGameCanonicalPath(previewGame)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 hover:text-cyan-300 font-sans font-bold shrink-0 inline-flex items-center gap-1"
                >
                  <span>Testar Rota</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
