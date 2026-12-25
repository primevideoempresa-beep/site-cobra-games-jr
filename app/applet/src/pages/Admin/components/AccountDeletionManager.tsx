import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UserCheck,
  Database,
  FileText,
  Mail,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  X,
  Check,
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
import { maskEmail } from '../../../lib/security';
import { toast } from 'sonner';

export const AccountDeletionManager: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<AccountDeletionRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedRequest, setSelectedRequest] = useState<AccountDeletionRequestRecord | null>(null);

  // Modal / editing state
  const [editStatus, setEditStatus] = useState<DeletionRequestStatusCode>('received');
  const [editVerificationStatus, setEditVerificationStatus] = useState<DeletionVerificationStatus>('pending_verification');
  const [verificationMethod, setVerificationMethod] = useState('Confirmação por e-mail de suporte');
  const [verificationEvidence, setVerificationEvidence] = useState('E-mail enviado e respondido pelo titular');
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
    setEditStatus(req.status || 'received');
    setEditVerificationStatus(req.verificationStatus || 'pending_verification');
    setVerificationMethod(req.verificationMethod || 'Confirmação por e-mail de suporte');
    setVerificationEvidence(req.verificationEvidence || 'E-mail respondido e validado pelo titular');
    setAdminNotes(req.adminNotes || '');
    setChecklist(req.deletionChecklist || { ...DEFAULT_DELETION_CHECKLIST });
  };

  const handleRunPurge = async () => {
    if (!selectedRequest) return;
    if (!window.confirm(`Deseja executar a varredura e exclusão permanente de dados no Firestore para o protocolo ${selectedRequest.protocol}?`)) {
      return;
    }

    setPurging(true);
    try {
      const result = await AccountDeletionService.executeFirestoreDataPurge(
        selectedRequest,
        user?.email || 'admin@cobragamesjr.com.br'
      );
      toast.success(`Varredura concluída! ${result.purgedCount} documento(s) removido(s) do Firestore.`);
      
      // Update local checklist & purge info
      setChecklist((prev) => ({
        ...prev,
        firestoreProfileDeleted: result.purgedCount > 0 || prev.firestoreProfileDeleted,
        cloudProgressDeleted: true,
        rewardsCurrencyDeleted: true,
        preferencesDeleted: true,
        associatedDataDeleted: true,
      }));

      // Reload requests list
      await loadRequests();
      // Refresh selected request reference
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
      toast.error('Não é possível marcar como concluído sem verificar a identidade do titular.');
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
      {/* Header & Stats Banner */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-widest text-purple-400">
              Conformidade Google Play & LGPD
            </span>
          </div>
          <h3 className="text-2xl font-black text-white">Solicitações de Exclusão de Contas (Raposa Lunar)</h3>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl">
            Gerencie pedidos públicos de exclusão de dados, verifique identidades e execute o expurgo definitivo em conformidade com as diretrizes do Android e da LGPD.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar Lista</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filtrar por protocolo, e-mail, nome ou UID..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-purple-500"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          {(['all', 'received', 'verifying_identity', 'in_progress', 'completed', 'rejected'] as const).map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-purple-600 text-white'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {st === 'all' ? 'Todos' : getStatusLabelPtBr(st as any)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-zinc-500 text-xs uppercase tracking-wider border-b border-zinc-800 bg-zinc-950/50">
                <th className="px-6 py-4 font-bold">Protocolo / Data</th>
                <th className="px-6 py-4 font-bold">Solicitante</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Identidade</th>
                <th className="px-6 py-4 font-bold">SLA</th>
                <th className="px-6 py-4 font-bold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 italic text-sm">
                    Carregando solicitações...
                  </td>
                </tr>
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-mono text-xs font-bold text-purple-400">{req.protocol}</div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {req.createdAt?.toDate ? req.createdAt.toDate().toLocaleString('pt-BR') : 'Recentemente'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-white text-sm">{req.fullName}</div>
                      <div className="text-xs text-zinc-400 font-mono">{req.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-purple-500/15 text-purple-300 border border-purple-500/30">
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
                    <td className="px-6 py-4 text-xs font-mono text-zinc-400">
                      {req.slaDays || 30} dias
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(req)}
                        className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-purple-600 text-zinc-300 hover:text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>Gerenciar</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-zinc-600 italic text-sm">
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <div className="font-mono text-xs text-purple-400 font-bold">{selectedRequest.protocol}</div>
                <h3 className="text-xl font-black text-white mt-0.5">Gerenciar Pedido de Exclusão</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Applicant Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
              <div>
                <div className="text-xs text-zinc-500 font-bold uppercase">Solicitante</div>
                <div className="text-white font-bold mt-0.5">{selectedRequest.fullName}</div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 font-bold uppercase">E-mail Cadastrado</div>
                <div className="text-cyan-300 font-mono mt-0.5 break-all">{selectedRequest.email}</div>
              </div>
              {selectedRequest.playerUid && (
                <div>
                  <div className="text-xs text-zinc-500 font-bold uppercase">UID de Jogador</div>
                  <div className="text-zinc-300 font-mono mt-0.5">{selectedRequest.playerUid}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-zinc-500 font-bold uppercase">Origem</div>
                <div className="text-zinc-300 mt-0.5 truncate">{selectedRequest.sourceUrl || 'Página Pública'}</div>
              </div>
              {selectedRequest.additionalNotes && (
                <div className="sm:col-span-2">
                  <div className="text-xs text-zinc-500 font-bold uppercase">Observações do Usuário</div>
                  <div className="text-zinc-300 mt-1 bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-xs">
                    {selectedRequest.additionalNotes}
                  </div>
                </div>
              )}
            </div>

            {/* Firestore Purge Trigger Section */}
            <div className="bg-purple-950/20 border border-purple-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-purple-400" />
                    <span>Varredura & Exclusão de Dados no Firestore</span>
                  </h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Remove automaticamente perfis, progresso, moedas e preferências nas coleções do Raposa Lunar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRunPurge}
                  disabled={purging}
                  className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all shrink-0 cursor-pointer inline-flex items-center gap-2 shadow-lg"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{purging ? 'Varrendo...' : 'Executar Expurgo'}</span>
                </button>
              </div>

              {selectedRequest.firestorePurgedCount !== undefined && selectedRequest.firestorePurgedCount > 0 && (
                <div className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                  ✓ Expurgo realizado com sucesso: {selectedRequest.firestorePurgedCount} documento(s) removido(s).
                </div>
              )}
            </div>

            {/* Processing Form */}
            <form onSubmit={handleSaveProcessing} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Status da Solicitação
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as DeletionRequestStatusCode)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="received">Recebida (aguardando validação)</option>
                    <option value="verifying_identity">Em verificação de identidade</option>
                    <option value="in_progress">Exclusão em andamento</option>
                    <option value="completed">Exclusão concluída</option>
                    <option value="rejected">Não concluída / Indeferida</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Status de Identidade
                  </label>
                  <select
                    value={editVerificationStatus}
                    onChange={(e) => setEditVerificationStatus(e.target.value as DeletionVerificationStatus)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="pending_verification">Aguardando verificação</option>
                    <option value="verified">Identidade verificada (Titular confirmado)</option>
                    <option value="failed">Verificação não confirmada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Método de Verificação
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={verificationMethod}
                    onChange={(e) => setVerificationMethod(e.target.value)}
                    placeholder="Ex.: Confirmação por e-mail"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Evidência / Observação de Verificação
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={verificationEvidence}
                    onChange={(e) => setVerificationEvidence(e.target.value)}
                    placeholder="Ex.: Resposta recebida do e-mail cadastrado"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Checklist */}
              <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Checklist de Exclusão de Dados
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.firebaseAuthDeleted}
                      onChange={(e) => setChecklist({ ...checklist, firebaseAuthDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Firebase Auth (Credencial removida)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.firestoreProfileDeleted}
                      onChange={(e) => setChecklist({ ...checklist, firestoreProfileDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Perfil e Dados no Firestore</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.cloudProgressDeleted}
                      onChange={(e) => setChecklist({ ...checklist, cloudProgressDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Progresso e Pontuação em Nuvem</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.rewardsCurrencyDeleted}
                      onChange={(e) => setChecklist({ ...checklist, rewardsCurrencyDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Moedas, Estrelas e Recompensas</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.preferencesDeleted}
                      onChange={(e) => setChecklist({ ...checklist, preferencesDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Preferências e Configurações</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                    <input
                      type="checkbox"
                      checked={checklist.associatedDataDeleted}
                      onChange={(e) => setChecklist({ ...checklist, associatedDataDeleted: e.target.checked })}
                      className="rounded bg-zinc-900 border-zinc-700 text-purple-600 w-4 h-4"
                    />
                    <span>Backups e Dados Associados</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Notas Administrativas Internas
                </label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Anotações internas sobre o andamento do protocolo..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs transition-all shadow-lg cursor-pointer inline-flex items-center gap-2"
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
