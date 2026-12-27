import React, { useState, useMemo } from 'react';
import {
  FolderKanban,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Gamepad2,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import { useAuth } from '../../../context/AuthContext';
import { getFriendlyFirestoreErrorMessage } from '../../../lib/firestoreError';
import { sanitizeSlug } from '../../../lib/storageService';
import { LoggerService } from '../../../services/logger';
import { CatalogService } from '../../../services/catalogService';
import { toast } from 'sonner';

export interface ManagedCategoryRecord {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  order?: number;
  active?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

interface CategoryManagerProps {
  categories: ManagedCategoryRecord[];
  games: Array<{ id: string; title?: string; category?: string }>;
}

const PRESET_COLORS = [
  { id: 'blue', label: 'Azul Elétrico', swatch: 'bg-blue-500' },
  { id: 'cyan', label: 'Ciano Neon', swatch: 'bg-cyan-400' },
  { id: 'emerald', label: 'Esmeralda', swatch: 'bg-emerald-500' },
  { id: 'indigo', label: 'Índigo', swatch: 'bg-indigo-500' },
  { id: 'amber', label: 'Âmbar', swatch: 'bg-amber-500' },
  { id: 'rose', label: 'Carmim', swatch: 'bg-rose-500' },
];

export const CategoryManager: React.FC<CategoryManagerProps> = ({ categories, games }) => {
  const { isAdmin } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ManagedCategoryRecord | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<ManagedCategoryRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [propagateRename, setPropagateRename] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: 'blue',
    order: 0,
    active: true,
  });

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : 999;
      const orderB = typeof b.order === 'number' ? b.order : 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }, [categories]);

  const gameCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of games) {
      const cat = String(g.category || '').trim();
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [games]);

  const unindexedGameCategories = useMemo(() => {
    const existingNames = new Set(categories.map((c) => c.name.trim().toLowerCase()));
    const missing = new Set<string>();
    for (const g of games) {
      const cat = String(g.category || '').trim();
      if (cat && !existingNames.has(cat.toLowerCase())) {
        missing.add(cat);
      }
    }
    return Array.from(missing);
  }, [categories, games]);

  const handleOpenModal = (cat?: ManagedCategoryRecord) => {
    if (cat) {
      setEditingCategory(cat);
      setFormData({
        name: cat.name || '',
        description: cat.description || '',
        color: cat.color || 'blue',
        order: typeof cat.order === 'number' ? cat.order : 0,
        active: cat.active !== false,
      });
      setPropagateRename(true);
    } else {
      setEditingCategory(null);
      setFormData({
        name: '',
        description: '',
        color: 'blue',
        order: categories.length,
        active: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleSyncFromGames = async () => {
    if (!isAdmin || isSyncing) return;
    const defaults = ['Ação', 'Aventura', 'Corrida', 'Arcade', 'Casual', 'Estratégia', '3D'];
    const existingNames = new Set(categories.map((c) => c.name.trim().toLowerCase()));
    const toCreate = Array.from(new Set([...unindexedGameCategories, ...defaults])).filter(
      (name) => !existingNames.has(name.toLowerCase())
    );

    if (toCreate.length === 0) {
      toast.info('Todas as categorias já estão sincronizadas no Firestore.');
      return;
    }

    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      toCreate.forEach((name, idx) => {
        const slug = sanitizeSlug(name);
        batch.set(
          doc(db, 'categories', slug),
          {
            name,
            slug,
            description: `Jogos da categoria ${name} no Cobra Games JR.`,
            color: PRESET_COLORS[idx % PRESET_COLORS.length].id,
            order: categories.length + idx,
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      });
      await batch.commit();
      toast.success(`${toCreate.length} categoria(s) sincronizada(s) com sucesso!`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao sincronizar categorias.'));
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSaving) return;

    const cleanName = formData.name.trim();
    if (!cleanName) {
      toast.error('Informe o nome da categoria.');
      return;
    }

    const slug = sanitizeSlug(cleanName);
    const duplicate = categories.find(
      (c) =>
        c.id !== editingCategory?.id &&
        (c.name.trim().toLowerCase() === cleanName.toLowerCase() || c.slug === slug)
    );
    if (duplicate) {
      toast.error(`Já existe uma categoria chamada "${duplicate.name}".`);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: cleanName,
        slug,
        description: formData.description.trim(),
        color: formData.color || 'blue',
        order: Number.isFinite(Number(formData.order)) ? Math.max(0, Math.trunc(Number(formData.order))) : 0,
        active: formData.active !== false,
        updatedAt: serverTimestamp(),
      };

      if (editingCategory) {
        await updateDoc(doc(db, 'categories', editingCategory.id), payload);

        // If category was renamed and propagation is enabled, update matching games in Firestore
        if (propagateRename && editingCategory.name !== cleanName) {
          const affectedGames = games.filter((g) => g.category === editingCategory.name);
          if (affectedGames.length > 0) {
            const batch = writeBatch(db);
            affectedGames.forEach((g) => {
              batch.update(doc(db, 'games', g.id), {
                category: cleanName,
                updatedAt: serverTimestamp(),
              });
            });
            await batch.commit();
            const token = await auth.currentUser?.getIdToken().catch(() => null);
            await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
          }
        }

        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Categoria atualizada: "${cleanName}"`,
          details: { categoryId: editingCategory.id },
          userEmail: auth.currentUser?.email,
        });
        toast.success(`Categoria "${cleanName}" atualizada!`);
      } else {
        await setDoc(doc(db, 'categories', slug), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        await LoggerService.log({
          category: 'database',
          level: 'info',
          message: `Nova categoria criada: "${cleanName}"`,
          details: { slug },
          userEmail: auth.currentUser?.email,
        });
        toast.success(`Categoria "${cleanName}" cadastrada!`);
      }

      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao salvar categoria.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (cat: ManagedCategoryRecord) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        active: cat.active === false,
        updatedAt: serverTimestamp(),
      });
      toast.success(`Categoria "${cat.name}" ${cat.active === false ? 'ativada' : 'desativada'}.`);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao atualizar status da categoria.'));
    }
  };

  const confirmDelete = async () => {
    if (!categoryToDelete || isDeleting || !isAdmin) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'categories', categoryToDelete.id));
      await LoggerService.log({
        category: 'database',
        level: 'warn',
        message: `Categoria removida: "${categoryToDelete.name}"`,
        details: { categoryId: categoryToDelete.id },
        userEmail: auth.currentUser?.email,
      });
      toast.success(`Categoria "${categoryToDelete.name}" excluída.`);
      setCategoryToDelete(null);
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao excluir categoria.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const getSwatchClass = (color?: string) =>
    PRESET_COLORS.find((c) => c.id === color)?.swatch || 'bg-blue-500';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-white flex items-center gap-2.5">
            <FolderKanban className="w-5 h-5 text-cyan-400" />
            <span>Categorias do Catálogo</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Organize as categorias exibidas no seletor de jogos. Renomear uma categoria atualiza automaticamente os jogos vinculados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncFromGames}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-cyan-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Sincronizar Padrões</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-blue-600/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Categoria</span>
          </button>
        </div>
      </div>

      {/* Alert for categories found in games but not registered */}
      {unindexedGameCategories.length > 0 && (
        <div className="bg-blue-600/10 border border-blue-500/30 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-200">
          <span>
            Detectamos categorias usadas em jogos ainda não registradas nesta lista:{' '}
            <strong className="text-white">{unindexedGameCategories.join(', ')}</strong>.
          </span>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncFromGames}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shrink-0 cursor-pointer"
          >
            Importar Agora
          </button>
        </div>
      )}

      {/* Categories Grid */}
      {sortedCategories.length === 0 ? (
        <div className="bg-[#0b1326] border border-slate-800 border-dashed rounded-3xl py-16 px-6 text-center space-y-3">
          <FolderKanban className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-base font-bold text-white">Nenhuma categoria gerenciada ainda</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Clique em "Sincronizar Padrões" para importar automaticamente as categorias do catálogo ou crie uma nova categoria.
          </p>
          <button
            type="button"
            onClick={handleSyncFromGames}
            disabled={isSyncing}
            className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Importar Categorias do Catálogo</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedCategories.map((cat) => {
            const count = gameCountByCategory[cat.name] || 0;
            const isActive = cat.active !== false;
            return (
              <div
                key={cat.id}
                className="bg-[#0b1326] border border-slate-800/90 hover:border-blue-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${getSwatchClass(cat.color)}`} />
                      <h4 className="text-base font-bold text-white truncate">{cat.name}</h4>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">#{cat.order ?? 0}</span>
                  </div>

                  <div className="text-xs font-mono text-cyan-400/90">/categoria/{cat.slug}</div>

                  <p className="text-xs text-slate-400 line-clamp-2 min-h-[2rem]">
                    {cat.description || 'Sem descrição editorial.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-300 font-bold tabular-nums">
                      <Gamepad2 className="w-3.5 h-3.5 text-blue-400" />
                      {count} {count === 1 ? 'jogo' : 'jogos'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                        isActive ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{isActive ? 'Ativa' : 'Oculta'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenModal(cat)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-blue-600/20 text-slate-300 hover:text-blue-300 transition-colors cursor-pointer"
                      aria-label={`Editar ${cat.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategoryToDelete(cat)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                      aria-label={`Excluir ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#020612]/85 backdrop-blur-md"
            onClick={() => { if (!isSaving) setIsModalOpen(false); }}
          />
          <div className="relative w-full max-w-lg bg-[#0b1326] border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
              </h3>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Nome *</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Corrida 3D"
                  className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Descrição</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descrição curta para organização e SEO..."
                  className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Cor de Destaque</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, color: c.id })}
                        className={`w-7 h-7 rounded-lg ${c.swatch} transition-transform cursor-pointer ${
                          formData.color === c.id ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
                        }`}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Ordem</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: Math.max(0, parseInt(e.target.value || '0', 10) || 0) })}
                    className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              {editingCategory && editingCategory.name !== formData.name.trim() && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-600/10 border border-blue-500/25 text-xs text-blue-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={propagateRename}
                    onChange={(e) => setPropagateRename(e.target.checked)}
                    className="mt-0.5 rounded bg-slate-900 border-slate-600"
                  />
                  <span>
                    Atualizar automaticamente a categoria de todos os jogos que atualmente usam "{editingCategory.name}".
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{isSaving ? 'Salvando...' : 'Salvar Categoria'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#020612]/90 backdrop-blur-md"
            onClick={() => { if (!isDeleting) setCategoryToDelete(null); }}
          />
          <div className="relative w-full max-w-md bg-[#0b1326] border border-rose-500/40 rounded-3xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Excluir Categoria</h3>
                <p className="text-[11px] font-bold uppercase text-rose-400">Ação Irreversível</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja remover a categoria <strong className="text-white">"{categoryToDelete.name}"</strong>?
              {(gameCountByCategory[categoryToDelete.name] || 0) > 0 && (
                <span className="block mt-2 text-amber-300">
                  Nota: {gameCountByCategory[categoryToDelete.name]} jogo(s) ainda utilizam este rótulo e não serão apagados.
                </span>
              )}
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setCategoryToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Confirmar Exclusão</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
