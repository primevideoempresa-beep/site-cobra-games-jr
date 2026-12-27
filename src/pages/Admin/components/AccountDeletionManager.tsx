import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Search,
  AlertTriangle,
  Database,
  RefreshCw,
  ChevronRight,
  X,
  Loader2,
} from 'lucide-react';
import {
  AccountDeletionService,
  AccountDeletionRequestRecord,
  DeletionRequestStatusCode,
  DeletionVerificationStatus,
  getStatusLabelPtBr,
  getVerificationLabelPtBr,
  DEFAULT_DELETION_CHECKLIST,
} from '../../../services/accountDeletionService';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'sonner';

export const AccountDeletionManager: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<AccountDeletionRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedRequest, setSelectedRequest] = useState<AccountDeletionRequestRecord | null>(null);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);

  const [editStatus, setEditStatus] = useState<DeletionRequestStatusCode>('received');
  const [editVerificationStatus, setEditVerificationStatus] =
    useState<DeletionVerificationStatus>('pending_verification');
  const [verificationMethod, setVerificationMethod] = useState('Confirmação por e-mail de suporte');
  const [verificationEvidence, setVerificationEvidence] = useState(
    'E-mail enviado e respondido pelo titular'
  );
  const [adminNotes, setAdminNotes] = useState('');
  const [checklist, setChecklist] = useState(DEFAULT_DELETION_CHECKLIST);
  const [purging, setPurging] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const list = await AccountDeletionService.listDeletionRequests();
      setRequests(list);
    } catch (err: any) {
      console.error('Error loading deletion requests:', err);
      toast.error('Erro ao carregar solicitações de exclusão.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleOpenDetail = (req: AccountDeletionRequestRecord) => {
    setSelectedRequest(req);
    setConfirmPurgeOpen(false);
    setEditStatus(req.status || 'received');
    setEditVerificationStatus(req.verificationStatus || 'pending_verification');
    setVerificationMethod(req.verificationMethod || 'Confirmação por e-mail de suporte');
    setVerificationEvidence(
      req.verificationEvidence || 'E-mail respondido e validado pelo titular'
    );
    setAdminNotes(req.adminNotes || '');
    setChecklist(req.deletionChecklist || { ...DEFAULT_DELETION_CHECKLIST });
  };

  const handleConfirmPurge = async () => {
    if (!selectedRequest || purging) return;

    setPurging(true);
    try {
      const result = await AccountDeletionService.executeFirestoreDataPurge(
        selectedRequest,
        user?.email || 'admin@cobragamesjr.com.br'
      );
      toast.success(
        `Varredura concluída! ${result.purgedCount} documento(s) removido(s) do Firestore.`
      );

      setChecklist((prev) => ({
        ...prev,
        firestoreProfileDeleted: result.purgedCount > 0 || prev.firestoreProfileDeleted,
        cloudProgressDeleted: true,
        rewardsCurrencyDeleted: true,
        preferencesDeleted: true,
        associatedDataDeleted: true,
      }));

      setConfirmPurgeOpen(false);
      await loadRequests();
      const updatedList = await AccountDeletionService.listDeletionRequests();
      const fresh = updatedList.find((r) => r.id === selectedRequest.id);
      if (fresh) setSelectedRequest(fresh);
    } catch (err: any) {
      console.error('Error executing firestore purge:', err);
      toast.error(err?.message || 'Erro ao executar exclusão de dados no Firestore.');
    } finally {
      setPurging(false);
    }
  };

  const handleSaveProcessing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || saving) return;

    if (editStatus === 'completed' && editVerificationStatus !== 'verified') {
      toast.error(
        'Não é possível marcar como concluído sem verificar a identidade do titular.'
      );
      return;
    }

    setSaving(true);
    try {
      await AccountDeletionService.updateDeletionRequestProcessing({
        request: selectedRequest,
        status: editStatus,
        verificationStatus: editVerificationStatus,
        verificationMethod,
        verificationEvidence,
        deletionChecklist: checklist,
        firestorePurgedCount: selectedRequest.firestorePurgedCount || 0,
        firestorePurgedPaths: selectedRequest.firestorePurgedPaths || [],
        adminNotes,
        adminEmail: user?.email || 'admin@cobragamesjr.com.br',
      });

      toast.success(`Protocolo ${selectedRequest.protocol} atualizado com sucesso!`);
      setSelectedRequest(null);
      await loadRequests();
    } catch (err: any) {
      console.error('Error updating deletion request:', err);
      toast.error(err?.message || 'Erro ao atualizar solicitação.');
    } finally {
      setSaving(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const q = searchFilter.toLowerCase();
    const matchesSearch =
      r.protocol.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.fullName.toLowerCase().includes(q) ||
      (r.playerUid && r.playerUid.toLowerCase().includes(q));
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              Conformidade Google Play & LGPD
            </span>
          </div>
          <h3 className="text-2xl font-black text-white">
            Solicitações de Exclusão de Contas (Raposa Lunar)
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Gerencie pedidos públicos de exclusão de dados, verifique identidades e execute o expurgo definitivo em conformidade com as diretrizes do Android e da LGPD.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar Lista</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filtrar por protocolo, e-mail, nome ou UID..."
            className="w-full bg-[#0b1326] border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          {(
            ['all', 'received', 'verifying_identity', 'in_progress', 'completed', 'rejected'] as const
          ).map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
                  : 'bg-[#0b1326] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {st === 'all' ? 'Todos' : getStatusLabelPtBr(st as any)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-[#0b1326] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800 bg-[#070d1c]">
                <th className="px-6 py-4 font-bold">Protocolo / Data</th>
                <th className="px-6 py-4 font-bold">Solicitante</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Identidade</th>
                <th className="px-6 py-4 font-bold">SLA</th>
                <th className="px-6 py-4 font-bold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 italic text-sm">
                    Carregando solicitações...
                  </td>
                </tr>
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-mono text-xs font-bold text-cyan-400">{req.protocol}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {req.createdAt?.toDate
                          ? req.createdAt.toDate().toLocaleString('pt-BR')
                          : 'Recentemente'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-white text-sm">{req.fullName}</div>
                      <div className="text-xs text-slate-400 font-mono">{req.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-500/15 text-cyan-300 border border-blue-500/30">
                        {getStatusLabelPtBr(req.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          req.verificationStatus === 'verified'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {getVerificationLabelPtBr(req.verificationStatus)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-400 tabular-nums">
                      {req.slaDays || 30} dias
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(req)}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>Gerenciar</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-slate-500 italic text-sm">
                    Nenhuma solicitação de exclusão encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail / Processing Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-[#020612]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0b1326] border border-slate-800 rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="font-mono text-xs text-cyan-400 font-bold">
                  {selectedRequest.protocol}
                </div>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Gerenciar Pedido de Exclusão
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRequest(null);
                  setConfirmPurgeOpen(false);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Applicant Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#060b18] p-4 rounded-2xl border border-slate-800">
              <div>
                <div className="text-xs text-slate-500 font-bold uppercase">Solicitante</div>
                <div className="text-white font-bold mt-0.5">{selectedRequest.fullName}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-bold uppercase">E-mail Cadastrado</div>
                <div className="text-cyan-300 font-mono mt-0.5 break-all">
                  {selectedRequest.email}
                </div>
              </div>
              {selectedRequest.playerUid && (
                <div>
                  <div className="text-xs text-slate-500 font-bold uppercase">UID de Jogador</div>
                  <div className="text-slate-300 font-mono mt-0.5">{selectedRequest.playerUid}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-slate-500 font-bold uppercase">Origem</div>
                <div className="text-slate-300 mt-0.5 truncate">
                  {selectedRequest.sourceUrl || 'Página Pública'}
                </div>
              </div>
              {selectedRequest.additionalNotes && (
                <div className="sm:col-span-2">
                  <div className="text-xs text-slate-500 font-bold uppercase">
                    Observações do Usuário
                  </div>
                  <div className="text-slate-300 mt-1 bg-[#0b1326] p-3 rounded-xl border border-slate-800 text-xs">
                    {selectedRequest.additionalNotes}
                  </div>
                </div>
              )}
            </div>

            {/* Firestore Purge Trigger Section (with inline confirmation modal — no window.confirm) */}
            <div className="bg-blue-950/30 border border-blue-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-400" />
                    <span>Varredura & Exclusão de Dados no Firestore</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Remove automaticamente perfis, progresso, moedas e preferências nas coleções do Raposa Lunar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmPurgeOpen(true)}
                  disabled={purging}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all shrink-0 cursor-pointer inline-flex items-center gap-2 shadow-lg shadow-blue-900/40"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{purging ? 'Varrendo...' : 'Executar Expurgo'}</span>
                </button>
              </div>

              {confirmPurgeOpen && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <p>
                      <strong>Operação irreversível:</strong> confirmar varredura e exclusão permanente dos dados no Firestore para o protocolo{' '}
                      <code className="font-mono text-white">{selectedRequest.protocol}</code>?
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={purging}
                      onClick={() => setConfirmPurgeOpen(false)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={purging}
                      onClick={handleConfirmPurge}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {purging ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Excluindo...</span>
                        </>
                      ) : (
                        <span>Confirmar Exclusão Permanente</span>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {selectedRequest.firestorePurgedCount !== undefined &&
                selectedRequest.firestorePurgedCount > 0 && (
                  <div className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                    Expurgo realizado com sucesso: {selectedRequest.firestorePurgedCount}{' '}
                    documento(s) removido(s).
                  </div>
                )}
            </div>

            {/* Processing Form */}
            <form onSubmit={handleSaveProcessing} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Status da Solicitação
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as DeletionRequestStatusCode)}
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="received">Recebida (aguardando validação)</option>
                    <option value="verifying_identity">Em verificação de identidade</option>
                    <option value="in_progress">Exclusão em andamento</option>
                    <option value="completed">Exclusão concluída</option>
                    <option value="rejected">Não concluída / Indeferida</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Status de Identidade
                  </label>
                  <select
                    value={editVerificationStatus}
                    onChange={(e) =>
                      setEditVerificationStatus(e.target.value as DeletionVerificationStatus)
                    }
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="pending_verification">Aguardando verificação</option>
                    <option value="verified">Identidade verificada (Titular confirmado)</option>
                    <option value="failed">Verificação não confirmada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Método de Verificação
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={verificationMethod}
                    onChange={(e) => setVerificationMethod(e.target.value)}
                    placeholder="Ex.: Confirmação por e-mail"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Evidência / Observação de Verificação
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={verificationEvidence}
                    onChange={(e) => setVerificationEvidence(e.target.value)}
                    placeholder="Ex.: Resposta recebida do e-mail cadastrado"
                    className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Checklist */}
              <div className="bg-[#060b18] p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Checklist de Exclusão de Dados
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.firebaseAuthDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, firebaseAuthDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Firebase Auth (Credencial removida)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.firestoreProfileDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, firestoreProfileDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Perfil e Dados no Firestore</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.cloudProgressDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, cloudProgressDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Progresso e Pontuação em Nuvem</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.rewardsCurrencyDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, rewardsCurrencyDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Moedas, Estrelas e Recompensas</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.preferencesDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, preferencesDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Preferências e Configurações</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={checklist.associatedDataDeleted}
                      onChange={(e) =>
                        setChecklist({ ...checklist, associatedDataDeleted: e.target.checked })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
                    />
                    <span>Backups e Dados Associados</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Notas Administrativas Internas
                </label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Anotações internas sobre o andamento do protocolo..."
                  className="w-full bg-[#060b18] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRequest(null);
                    setConfirmPurgeOpen(false);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-lg shadow-blue-900/40 cursor-pointer inline-flex items-center gap-2"
                >
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
