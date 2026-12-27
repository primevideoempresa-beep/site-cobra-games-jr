import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Image as ImageIcon,
  FolderArchive,
  UploadCloud,
  Trash2,
  Copy,
  RefreshCw,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Search,
  ShieldCheck,
  X,
  HardDrive,
} from 'lucide-react';
import {
  listStorageAssets,
  deleteStorageObjectByPath,
  checkStorageHealth,
  extractStoragePathFromUrl,
  type StorageAssetItem,
} from '../../../lib/storageService';
import { uploadImageFile } from '../../../lib/imageUpload';
import { extractGameAssetUrls } from '../../../lib/adminValidation';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'sonner';

interface MediaFileManagerProps {
  games: Array<{
    id: string;
    title?: string;
    image?: string;
    icon?: string;
    bannerUrl?: string;
    gameFileUrl?: string;
    iframeUrl?: string;
  }>;
  banners: Array<{ id: string; title?: string; imageUrl?: string }>;
}

type AssetTab = 'all' | 'covers' | 'banners' | 'games' | 'catalog_refs';

const formatBytes = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const MediaFileManager: React.FC<MediaFileManagerProps> = ({ games, banners }) => {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<AssetTab>('all');
  const [assets, setAssets] = useState<StorageAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [storageHealth, setStorageHealth] = useState<{
    available: boolean;
    configuredBucket: string;
    message: string;
    consoleUrl: string;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<StorageAssetItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setStorageError(null);
    try {
      const [health, listed] = await Promise.all([
        checkStorageHealth(),
        listStorageAssets(['covers', 'banners', 'games']),
      ]);
      setStorageHealth({
        available: health.available,
        configuredBucket: health.configuredBucket,
        message: health.message,
        consoleUrl: health.consoleUrl,
      });
      setAssets(listed.items);
      if (listed.error) {
        setStorageError(listed.error);
      }
    } catch (err: any) {
      setStorageError(err?.message || 'Erro ao consultar Firebase Storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  // Build map of every Storage path & URL currently used by games and banners
  const usageMap = useMemo(() => {
    const byPath = new Map<string, string[]>();
    const byUrl = new Map<string, string[]>();

    const register = (url: string | undefined, ownerLabel: string) => {
      const clean = String(url || '').trim();
      if (!clean) return;
      const curUrl = byUrl.get(clean) || [];
      if (!curUrl.includes(ownerLabel)) curUrl.push(ownerLabel);
      byUrl.set(clean, curUrl);

      const path = extractStoragePathFromUrl(clean);
      if (path) {
        const curPath = byPath.get(path) || [];
        if (!curPath.includes(ownerLabel)) curPath.push(ownerLabel);
        byPath.set(path, curPath);
      }
    };

    for (const g of games) {
      const label = `Jogo: ${g.title || g.id}`;
      for (const url of extractGameAssetUrls(g)) {
        register(url, label);
      }
    }
    for (const b of banners) {
      register(b.imageUrl, `Banner: ${b.title || b.id}`);
    }

    return { byPath, byUrl };
  }, [games, banners]);

  const getOwnersForAsset = useCallback(
    (asset: StorageAssetItem): string[] => {
      const fromPath = usageMap.byPath.get(asset.fullPath) || [];
      const fromUrl = usageMap.byUrl.get(asset.downloadUrl) || [];
      return Array.from(new Set([...fromPath, ...fromUrl]));
    },
    [usageMap]
  );

  // Catalog referenced assets (including local /assets/... and external URLs)
  const catalogImageRefs = useMemo(() => {
    const items: Array<{ key: string; url: string; label: string; type: string }> = [];
    for (const g of games) {
      if (g.image) items.push({ key: `g-img-${g.id}`, url: g.image, label: g.title || g.id, type: 'Capa de Jogo' });
      if (g.bannerUrl) items.push({ key: `g-ban-${g.id}`, url: g.bannerUrl, label: g.title || g.id, type: 'Banner do Jogo' });
      if (g.icon) items.push({ key: `g-ico-${g.id}`, url: g.icon, label: g.title || g.id, type: 'Ícone' });
    }
    for (const b of banners) {
      if (b.imageUrl) items.push({ key: `b-img-${b.id}`, url: b.imageUrl, label: b.title || b.id, type: 'Banner Carrossel' });
    }
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q) || i.url.toLowerCase().includes(q)) : items;
  }, [games, banners, search]);

  const filteredStorageAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      if (activeTab !== 'all' && activeTab !== 'catalog_refs' && item.folder !== activeTab) {
        return false;
      }
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.fullPath.toLowerCase().includes(q) ||
          item.contentType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [assets, activeTab, search]);

  const totalStorageSize = useMemo(
    () => assets.reduce((acc, a) => acc + (a.size || 0), 0),
    [assets]
  );

  const handleUploadNewImage = async (folder: 'cover' | 'banner', file?: File) => {
    if (!file || !isAdmin) return;
    setUploading(true);
    try {
      const res = await uploadImageFile(file, folder, file.name.replace(/\.[^.]+$/, ''));
      if (res.warning) {
        toast.warning(res.warning, { duration: 6000 });
      } else {
        toast.success('Imagem enviada ao Firebase Storage com sucesso!');
      }
      await loadAssets();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('URL copiada para a área de transferência.');
    } catch {
      toast.error('Não foi possível copiar automaticamente.');
    }
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete || isDeleting || !isAdmin) return;
    const owners = getOwnersForAsset(assetToDelete);
    if (owners.length > 0) {
      toast.error('Este arquivo está em uso no catálogo e está protegido contra exclusão.');
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteStorageObjectByPath(assetToDelete.fullPath);
      if (res.deleted || res.notFound) {
        toast.success(`Arquivo "${assetToDelete.name}" removido do Firebase Storage.`);
        setAssetToDelete(null);
        await loadAssets();
      } else {
        toast.error(res.error || 'Não foi possível excluir o arquivo.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Storage Status */}
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-xl font-black text-white flex items-center gap-2.5">
            <HardDrive className="w-5 h-5 text-cyan-400" />
            <span>Gerenciamento de Imagens & Arquivos</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Inspecione capas, banners e pacotes hospedados no Firebase Storage. Arquivos vinculados a jogos ou banners são protegidos automaticamente contra exclusão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="px-4 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-bold flex items-center gap-2 cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>Enviar Capa</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                handleUploadNewImage('cover', f);
              }}
            />
          </label>

          <label className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center gap-2 cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>Enviar Banner</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                handleUploadNewImage('banner', f);
              }}
            />
          </label>

          <button
            type="button"
            onClick={loadAssets}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase text-slate-400">Arquivos no Storage</div>
          <div className="text-2xl font-black text-white mt-1 tabular-nums">{assets.length}</div>
        </div>
        <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase text-slate-400">Espaço Listado</div>
          <div className="text-2xl font-black text-cyan-400 mt-1 tabular-nums">{formatBytes(totalStorageSize)}</div>
        </div>
        <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase text-slate-400">Mídias no Catálogo</div>
          <div className="text-2xl font-black text-blue-400 mt-1 tabular-nums">{catalogImageRefs.length}</div>
        </div>
        <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase text-slate-400">Status do Bucket</div>
          <div className={`text-sm font-bold mt-2 flex items-center gap-1.5 ${storageHealth?.available ? 'text-emerald-400' : 'text-amber-400'}`}>
            {storageHealth?.available ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Operacional</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="truncate">Verificar Console</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Todos (${assets.length})` },
              { id: 'covers', label: `Capas (${assets.filter((a) => a.folder === 'covers').length})` },
              { id: 'banners', label: `Banners (${assets.filter((a) => a.folder === 'banners').length})` },
              { id: 'games', label: `Arquivos de Jogos (${assets.filter((a) => a.folder === 'games').length})` },
              { id: 'catalog_refs', label: `Mídias do Catálogo (${catalogImageRefs.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#060b18] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar arquivo ou imagem..."
            className="w-full bg-[#060b18] border border-slate-800 focus:border-cyan-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
      </div>

      {/* Storage Error / Notice */}
      {storageError && activeTab !== 'catalog_refs' && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{storageError}</p>
            <p className="text-amber-200/80 mt-1">
              Você ainda pode consultar todas as mídias vinculadas aos jogos e banners na aba <strong>Mídias do Catálogo</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Asset Grid */}
      {activeTab === 'catalog_refs' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {catalogImageRefs.map((refItem) => (
            <div
              key={refItem.key}
              className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-[#060b18] overflow-hidden">
                <img src={refItem.url} alt={refItem.label} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">{refItem.type}</div>
                  <div className="text-sm font-bold text-white truncate">{refItem.label}</div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(refItem.url)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar URL</span>
                  </button>
                  {!refItem.url.startsWith('data:') && (
                    <a
                      href={refItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-white"
                      title="Abrir imagem"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-3" />
          <p className="text-xs font-bold uppercase tracking-widest">Consultando Firebase Storage...</p>
        </div>
      ) : filteredStorageAssets.length === 0 ? (
        <div className="bg-[#0b1326] border border-slate-800 border-dashed rounded-3xl py-16 text-center text-slate-400 space-y-2">
          <ImageIcon className="w-10 h-10 mx-auto text-slate-600" />
          <p className="text-sm font-bold text-white">Nenhum arquivo encontrado nesta pasta do Storage</p>
          <p className="text-xs text-slate-500">Envie novas capas/banners ou alterne para "Mídias do Catálogo".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredStorageAssets.map((asset) => {
            const owners = getOwnersForAsset(asset);
            const isImage = asset.contentType.startsWith('image/');

            return (
              <div
                key={asset.fullPath}
                className="bg-[#0b1326] border border-slate-800 hover:border-blue-500/40 rounded-2xl overflow-hidden flex flex-col transition-all"
              >
                <div className="aspect-[16/9] bg-[#060b18] relative flex items-center justify-center overflow-hidden">
                  {isImage ? (
                    <img src={asset.downloadUrl} alt={asset.name} className="w-full h-full object-cover" />
                  ) : (
                    <FolderArchive className="w-10 h-10 text-cyan-400" />
                  )}
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold bg-black/75 text-cyan-300 border border-slate-700">
                    {asset.folder}/
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white truncate" title={asset.name}>
                      {asset.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {formatBytes(asset.size)} · {asset.updated ? new Date(asset.updated).toLocaleDateString('pt-BR') : '—'}
                    </div>
                    {owners.length > 0 ? (
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-start gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">Em uso ({owners.length}): {owners.join(', ')}</span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">Não vinculado no catálogo</div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(asset.downloadUrl)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar URL</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={asset.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                        title="Abrir arquivo"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        disabled={owners.length > 0}
                        onClick={() => setAssetToDelete(asset)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title={
                          owners.length > 0
                            ? 'Protegido: arquivo em uso por jogo ou banner'
                            : 'Excluir arquivo do Storage'
                        }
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

      {/* Safe Delete Confirmation Modal */}
      {assetToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#020612]/90 backdrop-blur-md"
            onClick={() => { if (!isDeleting) setAssetToDelete(null); }}
          />
          <div className="relative w-full max-w-md bg-[#0b1326] border border-rose-500/40 rounded-3xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Excluir Arquivo do Storage</h3>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setAssetToDelete(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Confirmar exclusão permanente de <strong className="text-white font-mono">{assetToDelete.fullPath}</strong>?
              Verificamos que este arquivo não é referenciado por nenhum jogo ou banner ativo.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setAssetToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDeleteAsset}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Excluir Arquivo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
