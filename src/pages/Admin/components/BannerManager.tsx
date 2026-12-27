import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Loader2,
  Layers,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Sparkles,
  Flame,
  LayoutGrid,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  UploadCloud,
} from 'lucide-react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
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
import { deleteExclusiveGameStorageFiles } from '../../../lib/storageService';
import { validateSafeUrl, extractGameAssetUrls } from '../../../lib/adminValidation';
import { toast } from 'sonner';

export interface Banner {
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
  active: boolean;
  order: number;
  [key: string]: any;
}

interface BannerManagerProps {
  sharedBanners?: Banner[];
  sharedGames?: any[];
}

export const BannerManager: React.FC<BannerManagerProps> = ({ sharedBanners, sharedGames = [] }) => {
  const { isAdmin } = useAuth();
  const [localBanners, setLocalBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(!sharedBanners);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState<Banner | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState<Partial<Banner>>({
    badge: 'NOVIDADE',
    badgeColor: 'from-blue-600 to-cyan-500',
    badgeIcon: 'sparkles',
    title: '',
    highlight: '',
    description: '',
    imageUrl: '',
    targetId: 'jogos',
    ctaText: 'Jogar Agora',
    category: '',
    active: true,
    order: 0,
  });

  useEffect(() => {
    if (sharedBanners !== undefined) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'banners'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Banner));
        list.sort((a, b) => (typeof a.order === 'number' ? a.order : 999) - (typeof b.order === 'number' ? b.order : 999));
        setLocalBanners(list);
        setLoading(false);
        CatalogService.syncBannersFromAdmin(list).catch(() => {});
      },
      (err) => {
        console.error('Error listening banners:', buildFirestoreErrorInfo(err, OperationType.LIST, 'banners'));
        toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao carregar banners.'));
        setLoading(false);
      }
    );
    return unsub;
  }, [sharedBanners]);

  const banners = useMemo(() => {
    const raw = sharedBanners ?? localBanners;
    return [...raw].sort(
      (a, b) => (typeof a.order === 'number' ? a.order : 999) - (typeof b.order === 'number' ? b.order : 999)
    );
  }, [sharedBanners, localBanners]);

  const handleOpenModal = (banner?: Banner) => {
    if (banner) {
      setEditingBanner(banner);
      setFormData({ ...banner, active: banner.active !== false });
    } else {
      setEditingBanner(null);
      setFormData({
        badge: 'LANÇAMENTO',
        badgeColor: 'from-blue-600 to-cyan-500',
        badgeIcon: 'sparkles',
        title: '',
        highlight: '',
        description: '',
        imageUrl: '',
        targetId: 'jogos',
        ctaText: 'Jogar Agora',
        category: '',
        active: true,
        order: banners.length,
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSaving) return;

    const cleanTitle = String(formData.title || '').trim();
    const imgCheck = validateSafeUrl(formData.imageUrl, {
      required: true,
      allowRelative: true,
      allowDataImage: true,
      fieldLabel: 'URL da Imagem do Banner',
    });

    if (!cleanTitle) {
      toast.error('O título do banner é obrigatório.');
      return;
    }
    if (!imgCheck.valid) {
      toast.error(imgCheck.error || 'URL da imagem do banner inválida.');
      return;
    }

    setIsSaving(true);
    try {
      const base = editingBanner ? { ...editingBanner } : {};
      const merged: Record<string, any> = {
        ...base,
        ...formData,
        title: cleanTitle,
        imageUrl: imgCheck.normalized,
        order: Number.isFinite(Number(formData.order)) ? Math.max(0, Math.trunc(Number(formData.order))) : 0,
        active: formData.active !== false,
      };
      delete merged.id;
      if (editingBanner) delete merged.createdAt;

      const cleanPayload = Object.fromEntries(
        Object.entries(merged).filter(([, value]) => value !== undefined)
      );

      if (editingBanner) {
        await updateDoc(doc(db, 'banners', editingBanner.id), {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Banner atualizado: "${cleanTitle}"`,
          details: { bannerId: editingBanner.id },
          userEmail: auth.currentUser?.email,
        });
        toast.success('Banner atualizado com sucesso!');
      } else {
        const createdRef = await addDoc(collection(db, 'banners'), {
          ...cleanPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Novo banner criado: "${cleanTitle}"`,
          details: { bannerId: createdRef.id },
          userEmail: auth.currentUser?.email,
        });
        toast.success('Banner adicionado com sucesso!');
      }

      const token = await auth.currentUser?.getIdToken().catch(() => null);
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao salvar banner.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickUpload = async (banner: Banner, file?: File) => {
    if (!file || !isAdmin) return;
    try {
      const uploadRes = await uploadImageFile(file, 'banner', banner.title || 'banner');
      await updateDoc(doc(db, 'banners', banner.id), {
        imageUrl: uploadRes.imageUrl,
        updatedAt: serverTimestamp(),
      });
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
      if (uploadRes.warning) toast.warning(uploadRes.warning);
      toast.success(`Imagem do banner "${banner.title}" atualizada!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar imagem do banner.');
    }
  };

  const handleToggleActive = async (banner: Banner) => {
    if (!isAdmin) return;
    const nextActive = banner.active === false;
    try {
      await updateDoc(doc(db, 'banners', banner.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
      toast.success(`Banner "${banner.title}" ${nextActive ? 'ativado' : 'desativado'}.`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao atualizar status do banner.'));
    }
  };

  const handleMoveOrder = async (banner: Banner, direction: 'up' | 'down') => {
    if (!isAdmin) return;
    const idx = banners.findIndex((b) => b.id === banner.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= banners.length) return;
    const other = banners[swapIdx];
    try {
      const curOrder = typeof banner.order === 'number' ? banner.order : idx;
      const otherOrder = typeof other.order === 'number' ? other.order : swapIdx;
      await Promise.all([
        updateDoc(doc(db, 'banners', banner.id), {
          order: curOrder === otherOrder ? swapIdx : otherOrder,
          updatedAt: serverTimestamp(),
        }),
        updateDoc(doc(db, 'banners', other.id), {
          order: curOrder === otherOrder ? idx : curOrder,
          updatedAt: serverTimestamp(),
        }),
      ]);
      toast.success('Ordem dos banners atualizada.');
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao reordenar banners.'));
    }
  };

  const confirmDeleteBanner = async () => {
    if (!bannerToDelete || isDeleting || !isAdmin) return;
    setIsDeleting(true);
    const target = bannerToDelete;
    try {
      // Collect all URLs referenced by OTHER banners and ALL games to protect shared Storage files
      const otherUrls: string[] = [];
      for (const b of banners) {
        if (b.id !== target.id && b.imageUrl) otherUrls.push(String(b.imageUrl));
      }
      for (const g of sharedGames) {
        otherUrls.push(...extractGameAssetUrls(g));
      }

      await deleteDoc(doc(db, 'banners', target.id));

      if (target.imageUrl) {
        await deleteExclusiveGameStorageFiles([target.imageUrl], otherUrls).catch(() => {});
      }

      await LoggerService.log({
        category: 'database',
        level: 'warn',
        message: `Banner excluído: "${target.title}"`,
        details: { bannerId: target.id },
        userEmail: auth.currentUser?.email,
      });

      const token = await auth.currentUser?.getIdToken().catch(() => null);
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
      setBannerToDelete(null);
      toast.success(`Banner "${target.title}" excluído com sucesso.`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao excluir banner.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'flame':
        return <Flame className="w-4 h-4" />;
      case 'grid':
        return <LayoutGrid className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-3" />
        <p className="font-bold uppercase tracking-widest text-xs">Carregando banners...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Carrossel de Banners</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Gerencie os destaques visuais exibidos no topo da página inicial de cobragamesjr.com.br.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Banner</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {banners.length > 0 ? (
          banners.map((banner, idx) => (
            <div
              key={banner.id}
              className="bg-[#0b1326] border border-slate-800/90 hover:border-blue-500/40 rounded-3xl overflow-hidden flex flex-col transition-all shadow-lg shadow-black/25"
            >
              <label className="aspect-[16/9] relative block overflow-hidden bg-[#060b18] cursor-pointer group/upload">
                {banner.imageUrl ? (
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    className="w-full h-full object-cover group-hover/upload:opacity-50 transition-all duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600">
                    <ImageIcon className="w-12 h-12" />
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/upload:opacity-100 bg-black/50 transition-opacity">
                  <span className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-2">
                    <UploadCloud className="w-4 h-4" />
                    <span>Trocar Imagem</span>
                  </span>
                </div>

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    handleQuickUpload(banner, file);
                  }}
                />

                <div className="absolute top-3 left-3 flex items-center gap-2">
                  {banner.badge && (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black text-white uppercase bg-gradient-to-r ${banner.badgeColor || 'from-blue-600 to-cyan-500'}`}
                    >
                      {banner.badge}
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase backdrop-blur-md border ${
                      banner.active !== false
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : 'bg-slate-900/85 text-slate-300 border-slate-600/50'
                    }`}
                  >
                    {banner.active !== false ? 'Ativo' : 'Oculto'}
                  </span>
                </div>
              </label>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h4 className="text-white font-bold text-base mb-1 line-clamp-1">{banner.title}</h4>
                  <p className="text-slate-400 text-xs line-clamp-2 min-h-[2rem]">{banner.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-slate-800 rounded-lg text-cyan-400">
                      {getIcon(banner.badgeIcon)}
                    </div>
                    <span className="text-xs font-mono text-slate-400">#{banner.order ?? idx}</span>
                    <div className="flex items-center gap-0.5 ml-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveOrder(banner, 'up')}
                        className="p-1 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="Mover para antes"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === banners.length - 1}
                        onClick={() => handleMoveOrder(banner, 'down')}
                        className="p-1 rounded bg-slate-800/70 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                        title="Mover para depois"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(banner)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
                      title={banner.active !== false ? 'Ocultar banner' : 'Ativar banner'}
                    >
                      {banner.active !== false ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4 text-slate-500" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenModal(banner)}
                      className="p-2 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl transition-colors cursor-pointer"
                      aria-label={`Editar ${banner.title}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerToDelete(banner)}
                      className="p-2 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-xl transition-colors cursor-pointer"
                      aria-label={`Excluir ${banner.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-slate-500 bg-[#0b1326] border border-slate-800 border-dashed rounded-3xl">
            <Layers className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-bold uppercase tracking-widest text-xs">Nenhum banner cadastrado</p>
          </div>
        )}
      </div>

      {/* Create / Edit Banner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#020612]/85 backdrop-blur-md"
            onClick={() => { if (!isSaving) setIsModalOpen(false); }}
          />
          <div className="relative w-full max-w-2xl bg-[#0a1224] border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-slate-800 flex justify-between items-center bg-[#0d1933]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl text-white">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-black text-white">
                  {editingBanner ? 'Editar Banner' : 'Novo Banner'}
                </h3>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Título do Banner *</label>
                  <input
                    required
                    maxLength={200}
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Selo (Ex: LANÇAMENTO)</label>
                  <input
                    maxLength={60}
                    value={formData.badge || ''}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Gradiente do Selo</label>
                  <input
                    maxLength={100}
                    value={formData.badgeColor || ''}
                    onChange={(e) => setFormData({ ...formData, badgeColor: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none"
                    placeholder="from-blue-600 to-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Ícone</label>
                  <select
                    value={formData.badgeIcon || 'sparkles'}
                    onChange={(e) => setFormData({ ...formData, badgeIcon: e.target.value as any })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  >
                    <option value="sparkles" className="bg-[#0b1326]">Brilho (Lançamento)</option>
                    <option value="flame" className="bg-[#0b1326]">Fogo (Novidade)</option>
                    <option value="grid" className="bg-[#0b1326]">Grade (Categorias)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Destaque</label>
                  <input
                    maxLength={120}
                    value={formData.highlight || ''}
                    onChange={(e) => setFormData({ ...formData, highlight: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Descrição</label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none resize-none"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Imagem do Banner *</label>
                  <div className="flex gap-2.5">
                    <input
                      required
                      value={formData.imageUrl || ''}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      className="flex-1 bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs font-mono text-white focus:outline-none"
                      placeholder="URL da imagem ou envie abaixo..."
                    />
                    <label className="cursor-pointer bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shrink-0">
                      {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                      <span>{uploadingImage ? 'Enviando...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingImage}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingImage(true);
                          try {
                            const uploadRes = await uploadImageFile(file, 'banner', formData.title || 'banner');
                            setFormData((prev) => ({ ...prev, imageUrl: uploadRes.imageUrl }));
                            if (uploadRes.warning) toast.warning(uploadRes.warning);
                            toast.success('Imagem carregada com sucesso!');
                          } catch (err: any) {
                            toast.error(err?.message || 'Erro ao enviar imagem.');
                          } finally {
                            setUploadingImage(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                  {formData.imageUrl && (
                    <div className="relative w-full aspect-[16/5] rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                      <img src={formData.imageUrl} alt="Prévia do banner" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, imageUrl: '' })}
                        className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-rose-600 text-white rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Alvo (Seção / ID)</label>
                  <input
                    maxLength={100}
                    value={formData.targetId || ''}
                    onChange={(e) => setFormData({ ...formData, targetId: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Texto do Botão (CTA)</label>
                  <input
                    maxLength={80}
                    value={formData.ctaText || ''}
                    onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Ordem</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.order ?? 0}
                    onChange={(e) => setFormData({ ...formData, order: Math.max(0, parseInt(e.target.value || '0', 10) || 0) })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, active: formData.active === false })}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border cursor-pointer ${
                      formData.active !== false
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {formData.active !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    <span>{formData.active !== false ? 'Banner Ativo' : 'Banner Oculto'}</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving || uploadingImage}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center gap-2 cursor-pointer"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{editingBanner ? 'Salvar Alterações' : 'Criar Banner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Banner Deletion */}
      {bannerToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#020612]/90 backdrop-blur-md"
            onClick={() => { if (!isDeleting) setBannerToDelete(null); }}
          />
          <div className="relative w-full max-w-md bg-[#0b1326] border border-rose-500/40 rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 bg-rose-500/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Excluir Banner</h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">Ação Irreversível</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setBannerToDelete(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {bannerToDelete.imageUrl && (
                <div className="aspect-[16/6] rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                  <img src={bannerToDelete.imageUrl} alt={bannerToDelete.title} className="w-full h-full object-cover" />
                </div>
              )}
              <p className="text-xs text-slate-300 leading-relaxed">
                Deseja excluir permanentemente o banner <strong className="text-white">"{bannerToDelete.title}"</strong>?
                Arquivos compartilhados por outros banners ou jogos serão preservados.
              </p>
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setBannerToDelete(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDeleteBanner}
                  className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  <span>{isDeleting ? 'Excluindo...' : 'Confirmar Exclusão'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
