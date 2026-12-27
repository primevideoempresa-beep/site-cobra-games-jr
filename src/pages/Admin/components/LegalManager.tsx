import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  History,
  ShieldCheck,
  Save,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Database,
  Eye,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import {
  LegalDocument,
  LegalDocumentVersion,
  LegalSection,
  PrivacyRequestRecord,
  PrivacyRequestStatus,
  formatIsoDatePtBr
} from '../../../data/legalDocuments';
import { LegalService } from '../../../services/legalService';

type SubTab = 'editor' | 'history' | 'lgpd';

function bumpVersion(current: string, part: 'patch' | 'minor'): string {
  const nums = current.split('.').map((n) => parseInt(n, 10));
  if (nums.length !== 3 || nums.some((n) => Number.isNaN(n))) {
    return `${current}.1`;
  }
  if (part === 'minor') return `${nums[0]}.${nums[1] + 1}.0`;
  return `${nums[0]}.${nums[1]}.${nums[2] + 1}`;
}

function countPlaceholders(doc: LegalDocument): number {
  const raw = JSON.stringify(doc.sections) + ' ' + doc.summary;
  const matches = raw.match(/\[PREENCHER:[^\]]+\]/g);
  return matches ? matches.length : 0;
}

function formatTs(ts: any): string {
  if (!ts) return '—';
  try {
    const d =
      typeof ts.toDate === 'function'
        ? ts.toDate()
        : typeof ts.seconds === 'number'
        ? new Date(ts.seconds * 1000)
        : new Date(ts);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-BR');
  } catch {
    return '—';
  }
}

export const LegalManager: React.FC = () => {
  const { user } = useAuth();
  const [subTab, setSubTab] = useState<SubTab>('editor');
  const [documents, setDocuments] = useState<LegalDocument[]>(LegalService.getDefaultDocuments());
  const [selectedSlug, setSelectedSlug] = useState<string>('politica-de-privacidade');
  const [draft, setDraft] = useState<LegalDocument | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // History state
  const [versions, setVersions] = useState<LegalDocumentVersion[]>([]);
  const [historyFilterSlug, setHistoryFilterSlug] = useState<string>('all');
  const [previewVersion, setPreviewVersion] = useState<LegalDocumentVersion | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // LGPD requests & consents state
  const [requests, setRequests] = useState<PrivacyRequestRecord[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [loadingLgpd, setLoadingLgpd] = useState(false);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, PrivacyRequestStatus>>({});
  const [updatingReqId, setUpdatingReqId] = useState<string | null>(null);

  const loadDocuments = async (forceRefresh = false) => {
    const list = await LegalService.getAllDocuments(forceRefresh);
    setDocuments(list);
    const found = list.find((d) => d.slug === selectedSlug) || list[0];
    if (found) {
      setDraft(JSON.parse(JSON.stringify(found)));
    }
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const list = await LegalService.getDocumentVersions();
      setVersions(list);
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadLgpdData = async () => {
    setLoadingLgpd(true);
    try {
      const [reqs, cns] = await Promise.all([
        LegalService.listPrivacyRequests().catch(() => []),
        LegalService.listConsentRecords(100).catch(() => [])
      ]);
      setRequests(reqs);
      setConsents(cns);
      const nMap: Record<string, string> = {};
      const sMap: Record<string, PrivacyRequestStatus> = {};
      reqs.forEach((r) => {
        if (r.id) {
          nMap[r.id] = r.adminNotes || '';
          sMap[r.id] = r.status;
        }
      });
      setNotesDraft(nMap);
      setStatusDraft(sMap);
    } finally {
      setLoadingLgpd(false);
    }
  };

  useEffect(() => {
    loadDocuments(true);
  }, []);

  useEffect(() => {
    const found = documents.find((d) => d.slug === selectedSlug);
    if (found) {
      setDraft(JSON.parse(JSON.stringify(found)));
      setChangeNote('');
    }
  }, [selectedSlug, documents]);

  useEffect(() => {
    if (subTab === 'history') loadHistory();
    if (subTab === 'lgpd') loadLgpdData();
  }, [subTab]);

  const handleSeedAll = async () => {
    setSeeding(true);
    try {
      const { seeded } = await LegalService.seedDefaultDocuments(user?.email || 'admin');
      if (seeded > 0) {
        toast.success(`${seeded} documento(s) jurídico(s) sincronizado(s) com o Firestore.`);
      } else {
        toast.info('Todos os documentos jurídicos já estão registrados no Firestore.');
      }
      await loadDocuments(true);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao sincronizar documentos no Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!changeNote.trim()) {
      toast.error('Descreva a nota de alteração antes de publicar a nova versão.');
      return;
    }
    if (!draft.version.trim()) {
      toast.error('Informe o número da versão (ex.: 3.0.1).');
      return;
    }

    setPublishing(true);
    try {
      await LegalService.publishDocumentVersion(draft, changeNote, user?.email || 'admin');
      toast.success(
        `Versão v${draft.version} de "${draft.shortTitle}" publicada com histórico imutável preservado.`
      );
      setChangeNote('');
      await loadDocuments(true);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao publicar nova versão do documento.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSectionChange = (index: number, patch: Partial<LegalSection>) => {
    if (!draft) return;
    const nextSections = [...draft.sections];
    nextSections[index] = { ...nextSections[index], ...patch };
    setDraft({ ...draft, sections: nextSections });
  };

  const handleAddSection = () => {
    if (!draft) return;
    const nextIdx = draft.sections.length + 1;
    setDraft({
      ...draft,
      sections: [
        ...draft.sections,
        {
          id: `secao-${nextIdx}-${Date.now().toString(36)}`,
          title: `${nextIdx}. Nova Seção`,
          paragraphs: ['Descreva o conteúdo desta cláusula de forma clara e objetiva.']
        }
      ]
    });
  };

  const handleRemoveSection = (index: number) => {
    if (!draft || draft.sections.length <= 1) return;
    const nextSections = draft.sections.filter((_, i) => i !== index);
    setDraft({ ...draft, sections: nextSections });
  };

  const handleUpdateRequest = async (reqId: string) => {
    setUpdatingReqId(reqId);
    try {
      await LegalService.updatePrivacyRequestStatus(
        reqId,
        statusDraft[reqId] || 'in_review',
        notesDraft[reqId] || '',
        user?.email || 'admin'
      );
      toast.success('Solicitação LGPD atualizada com sucesso.');
      await loadLgpdData();
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao atualizar solicitação.');
    } finally {
      setUpdatingReqId(null);
    }
  };

  const filteredVersions = useMemo(() => {
    if (historyFilterSlug === 'all') return versions;
    return versions.filter((v) => v.slug === historyFilterSlug);
  }, [versions, historyFilterSlug]);

  const consentSummary = useMemo(() => {
    const total = consents.length;
    const analyticsOn = consents.filter((c) => c.analytics === true).length;
    const marketingOn = consents.filter((c) => c.marketing === true).length;
    const termsOn = consents.filter((c) => c.termsAccepted === true).length;
    return { total, analyticsOn, marketingOn, termsOn };
  }, [consents]);

  return (
    <div className="space-y-8">
      {/* Sub-navigation bar */}
      <div className="bg-[#0b1326] border border-slate-800 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('editor')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              subTab === 'editor'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Editor de Políticas</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              subTab === 'history'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico Imutável</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('lgpd')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              subTab === 'lgpd'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Solicitações LGPD & Consentimentos</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Database className="w-4 h-4 text-cyan-400" />
            <span>{seeding ? 'Sincronizando...' : 'Sincronizar Base no Firestore'}</span>
          </button>
          <Link
            to="/central-juridica"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
          >
            <span>Ver Central Pública</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* TAB 1: POLICY EDITOR */}
      {subTab === 'editor' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Document selector list */}
          <div className="xl:col-span-4 bg-[#0b1326] border border-slate-800 rounded-3xl p-5 space-y-2 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 pb-2 border-b border-slate-800">
              Documentos Legais ({documents.length})
            </h3>
            <div className="space-y-1.5 max-h-[680px] overflow-y-auto pr-1">
              {documents.map((doc) => {
                const pendingFields = countPlaceholders(doc);
                const isSelected = doc.slug === selectedSlug;
                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => setSelectedSlug(doc.slug)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600/15 border-cyan-500/50 text-white'
                        : 'bg-[#060b18]/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm truncate">{doc.shortTitle}</span>
                      <span className="text-[11px] font-mono font-bold text-cyan-400 shrink-0">
                        v{doc.version}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Atualizado: {doc.updatedAt}</span>
                      {pendingFields > 0 && (
                        <span className="text-amber-400 font-semibold">
                          {pendingFields} campo(s) pendente(s)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Document editor form */}
          <div className="xl:col-span-8 bg-[#0b1326] border border-slate-800 rounded-3xl p-6 sm:p-8">
            {draft ? (
              <form onSubmit={handlePublish} className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800">
                  <div>
                    <p className="text-xs font-mono text-cyan-400 mb-1">
                      /{draft.slug} · Publicado em {formatIsoDatePtBr(draft.publishedAt)}
                    </p>
                    <h3 className="text-xl font-black text-white">{draft.title}</h3>
                  </div>
                  <Link
                    to={draft.routePath}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                  >
                    <span>Abrir Página</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {countPlaceholders(draft) > 0 && (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p>
                      Este documento contém{' '}
                      <strong>{countPlaceholders(draft)} marcador(es) [PREENCHER: ...]</strong>{' '}
                      aguardando dados empresariais ou jurídicos oficiais (como CNPJ, Razão Social,
                      DPO ou Comarca). Preencha e publique uma nova versão quando disponível.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Título do Documento
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#060b18] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Versão a Publicar
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft.version}
                        onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-[#060b18] border border-slate-800 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, version: bumpVersion(draft.version, 'patch') })
                        }
                        className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        title="Incrementar revisão (+0.0.1)"
                      >
                        +Patch
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, version: bumpVersion(draft.version, 'minor') })
                        }
                        className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        title="Incrementar versão menor (+0.1.0)"
                      >
                        +Minor
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Resumo Executivo
                  </label>
                  <textarea
                    rows={2}
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#060b18] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Base Legal (separada por ponto e vírgula ";")
                  </label>
                  <input
                    type="text"
                    value={draft.legalBasis.join('; ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        legalBasis: e.target.value
                          .split(';')
                          .map((s) => s.trim())
                          .filter(Boolean)
                      })
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-[#060b18] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {/* Sections Editor */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-extrabold text-white">
                      Seções do Documento ({draft.sections.length})
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddSection}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-400 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar Seção</span>
                    </button>
                  </div>

                  {draft.sections.map((section, idx) => (
                    <div
                      key={section.id || idx}
                      className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-3"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={section.title}
                          onChange={(e) => handleSectionChange(idx, { title: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#0b1326] border border-slate-800 text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
                        />
                        {draft.sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSection(idx)}
                            className="p-2 rounded-xl bg-[#0b1326] hover:bg-red-500/20 text-slate-500 hover:text-red-400 cursor-pointer"
                            title="Remover seção"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Parágrafos (separe cada parágrafo com uma linha em branco)
                        </label>
                        <textarea
                          rows={4}
                          value={section.paragraphs.join('\n\n')}
                          onChange={(e) =>
                            handleSectionChange(idx, {
                              paragraphs: e.target.value
                                .split(/\n\s*\n/)
                                .map((p) => p.trim())
                                .filter(Boolean)
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#0b1326] border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-cyan-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Itens de lista / tópicos (opcional — um item por linha)
                        </label>
                        <textarea
                          rows={3}
                          value={(section.bullets || []).join('\n')}
                          onChange={(e) => {
                            const lines = e.target.value
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean);
                            handleSectionChange(idx, {
                              bullets: lines.length > 0 ? lines : undefined
                            });
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#0b1326] border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mandatory Change Log Note & Publish */}
                <div className="p-5 rounded-2xl bg-[#060b18] border border-cyan-500/30 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1.5">
                      Registro de Alteração (Obrigatório para publicar) *
                    </label>
                    <textarea
                      required
                      rows={2}
                      maxLength={500}
                      value={changeNote}
                      onChange={(e) => setChangeNote(e.target.value)}
                      placeholder="Ex.: Preenchimento do CNPJ oficial e atualização do nome do Encarregado (DPO)."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#0b1326] border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Ao publicar, um snapshot imutável será gravado em{' '}
                      <code>legal_document_versions</code>. Versões anteriores jamais são apagadas.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="submit"
                      disabled={publishing}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-black transition-all cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>
                        {publishing ? 'Publicando versão...' : `Publicar Versão v${draft.version}`}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <p className="text-slate-500 text-sm">Selecione um documento à esquerda.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: IMMUTABLE VERSION HISTORY */}
      {subTab === 'history' && (
        <div className="bg-[#0b1326] border border-slate-800 rounded-3xl overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-white">
                Histórico Imutável de Versões Publicadas
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Protegido por regras do Firestore (update/delete bloqueados). Nenhuma edição apaga
                versões anteriores.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={historyFilterSlug}
                onChange={(e) => setHistoryFilterSlug(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#060b18] border border-slate-700 text-xs text-white"
              >
                <option value="all">Todos os documentos</option>
                {documents.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.shortTitle}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadHistory}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Atualizar histórico"
              >
                <RefreshCw className={`w-4 h-4 ${loadingHistory ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-800">
                  <th className="px-6 py-4 font-bold">Documento</th>
                  <th className="px-6 py-4 font-bold">Versão</th>
                  <th className="px-6 py-4 font-bold">Data</th>
                  <th className="px-6 py-4 font-bold">Alteração Realizada</th>
                  <th className="px-6 py-4 font-bold">Responsável</th>
                  <th className="px-6 py-4 font-bold text-right">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredVersions.length > 0 ? (
                  filteredVersions.map((ver) => (
                    <tr key={ver.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-white">{ver.title}</td>
                      <td className="px-6 py-4 text-xs font-mono text-cyan-400 font-bold">
                        v{ver.version}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                        {ver.createdAt ? formatTs(ver.createdAt) : ver.updatedAt}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 max-w-md">{ver.changeNote}</td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-500">
                        {ver.publishedBy || 'Admin'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewVersion(ver)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspecionar</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm italic">
                      Nenhum snapshot histórico encontrado ainda no Firestore. Clique em
                      &ldquo;Sincronizar Base no Firestore&rdquo; ou publique uma versão no Editor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {previewVersion && (
            <div className="p-6 border-t border-slate-800 bg-[#060b18] space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-base font-black text-white">
                    Snapshot Arquivado: {previewVersion.title} (v{previewVersion.version})
                  </h4>
                  <p className="text-xs text-slate-400">
                    Nota: {previewVersion.changeNote} · Publicado por {previewVersion.publishedBy}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewVersion(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-white cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto space-y-4 pr-2 text-xs text-slate-300 leading-relaxed">
                {previewVersion.sections.map((s) => (
                  <div key={s.id} className="space-y-1.5">
                    <p className="font-bold text-white">{s.title}</p>
                    {s.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LGPD REQUESTS & CONSENTS */}
      {subTab === 'lgpd' && (
        <div className="space-y-8">
          {/* Consent metrics cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-5">
              <div className="text-xs text-slate-400 font-semibold">Registros de Consentimento</div>
              <div className="text-2xl font-black text-white mt-1">{consentSummary.total}</div>
            </div>
            <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-5">
              <div className="text-xs text-slate-400 font-semibold">Analytics Autorizado</div>
              <div className="text-2xl font-black text-emerald-400 mt-1">
                {consentSummary.analyticsOn}
              </div>
            </div>
            <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-5">
              <div className="text-xs text-slate-400 font-semibold">Marketing Autorizado</div>
              <div className="text-2xl font-black text-amber-400 mt-1">
                {consentSummary.marketingOn}
              </div>
            </div>
            <div className="bg-[#0b1326] border border-slate-800 rounded-2xl p-5">
              <div className="text-xs text-slate-400 font-semibold">Aceites de Termos</div>
              <div className="text-2xl font-black text-cyan-400 mt-1">
                {consentSummary.termsOn}
              </div>
            </div>
          </div>

          {/* LGPD Requests Queue */}
          <div className="bg-[#0b1326] border border-slate-800 rounded-3xl overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Solicitações de Titulares de Dados (LGPD — Art. 18)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Pedidos recebidos pela Central Jurídica e pela página de exclusão do app Sub Surf
                  (prazo recomendado: até 15 dias).
                </p>
              </div>
              <button
                type="button"
                onClick={loadLgpdData}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Atualizar solicitações"
              >
                <RefreshCw className={`w-4 h-4 ${loadingLgpd ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="divide-y divide-slate-800/70">
              {requests.length > 0 ? (
                requests.map((req) => (
                  <div key={req.id} className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-black text-cyan-400 bg-blue-600/10 border border-cyan-500/30 px-2.5 py-1 rounded-lg">
                          {req.protocol}
                        </span>
                        <span className="text-sm font-bold text-white">{req.fullName}</span>
                        <span className="text-xs font-mono text-slate-400">({req.email})</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTs(req.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                      <span>
                        <strong className="text-slate-200">Tipo:</strong> {req.type}
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-slate-200">Escopo:</strong> {req.scope}
                      </span>
                      {req.visitorId && (
                        <>
                          <span>·</span>
                          <span className="font-mono">
                            <strong className="text-slate-200">VisitorID:</strong> {req.visitorId}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-sm text-slate-300 bg-[#060b18] border border-slate-800 rounded-xl p-4 whitespace-pre-wrap">
                      {req.details}
                    </p>

                    {req.id && (
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">
                            Status do Atendimento
                          </label>
                          <select
                            value={statusDraft[req.id] || req.status}
                            onChange={(e) =>
                              setStatusDraft({
                                ...statusDraft,
                                [req.id!]: e.target.value as PrivacyRequestStatus
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#060b18] border border-slate-700 text-xs text-white"
                          >
                            <option value="pending">Pendente</option>
                            <option value="in_review">Em análise</option>
                            <option value="completed">Concluída</option>
                            <option value="rejected">Indeferida / Não aplicável</option>
                          </select>
                        </div>
                        <div className="md:col-span-7">
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">
                            Registro interno da tratativa (auditoria)
                          </label>
                          <input
                            type="text"
                            value={notesDraft[req.id] ?? ''}
                            onChange={(e) =>
                              setNotesDraft({ ...notesDraft, [req.id!]: e.target.value })
                            }
                            placeholder="Ex.: Titularidade confirmada e mensagens removidas em dd/mm/aaaa."
                            className="w-full px-3 py-2 rounded-xl bg-[#060b18] border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <button
                            type="button"
                            disabled={updatingReqId === req.id}
                            onClick={() => handleUpdateRequest(req.id!)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{updatingReqId === req.id ? 'Salvando...' : 'Atualizar'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-10 text-center text-slate-500 text-sm italic">
                  Nenhuma solicitação LGPD registrada até o momento.
                </div>
              )}
            </div>
          </div>

          {/* Recent Immutable Consent Log */}
          <div className="bg-[#0b1326] border border-slate-800 rounded-3xl overflow-hidden">
            <div className="p-6 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">
                Últimos Registros de Consentimento (Anonimizados e Imutáveis)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-500 uppercase tracking-wider border-b border-slate-800">
                    <th className="px-6 py-3 font-bold">Data/Hora</th>
                    <th className="px-6 py-3 font-bold">Origem</th>
                    <th className="px-6 py-3 font-bold">Analytics</th>
                    <th className="px-6 py-3 font-bold">Marketing</th>
                    <th className="px-6 py-3 font-bold">Termos Aceitos</th>
                    <th className="px-6 py-3 font-bold">Versão Termos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {consents.slice(0, 25).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/20">
                      <td className="px-6 py-3 text-slate-400 whitespace-nowrap">
                        {formatTs(c.createdAt)}
                      </td>
                      <td className="px-6 py-3 font-mono text-slate-300">{c.source || 'banner'}</td>
                      <td className="px-6 py-3 font-bold">
                        <span className={c.analytics ? 'text-emerald-400' : 'text-slate-500'}>
                          {c.analytics ? 'Sim' : 'Não'}
                        </span>
                      </td>
                      <td className="px-6 py-3 font-bold">
                        <span className={c.marketing ? 'text-amber-400' : 'text-slate-500'}>
                          {c.marketing ? 'Sim' : 'Não'}
                        </span>
                      </td>
                      <td className="px-6 py-3 font-bold">
                        <span className={c.termsAccepted ? 'text-cyan-400' : 'text-slate-500'}>
                          {c.termsAccepted ? 'Sim' : 'Não'}
                        </span>
                      </td>
                      <td className="px-6 py-3 font-mono text-slate-300">
                        v{c.termsVersion || '3.0.0'}
                      </td>
                    </tr>
                  ))}
                  {consents.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">
                        Nenhum registro de consentimento gravado ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
