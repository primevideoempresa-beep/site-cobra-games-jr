import React, { useState, useEffect } from 'react';
import {
  Globe,
  Save,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  Database,
  CheckCircle2,
  ExternalLink,
  Megaphone,
} from 'lucide-react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, firebaseAuthMeta } from '../../../lib/firebase';
import { useAuth } from '../../../context/AuthContext';
import { CatalogService } from '../../../services/catalogService';
import { LoggerService } from '../../../services/logger';
import { validateSafeUrl } from '../../../lib/adminValidation';
import { getFriendlyFirestoreErrorMessage } from '../../../lib/firestoreError';
import { toast } from 'sonner';

interface SiteSettingsData {
  siteName: string;
  tagline: string;
  officialDomain: string;
  supportEmail: string;
  defaultSeoDescription: string;
  announcementEnabled: boolean;
  announcementText: string;
  defaultGameDisplayMode: string;
  maintenanceBannerEnabled: boolean;
}

const DEFAULT_SETTINGS: SiteSettingsData = {
  siteName: 'Cobra Games Jr',
  tagline: 'Jogos Online Grátis para Navegador e Celular',
  officialDomain: 'https://www.cobragamesjr.com.br',
  supportEmail: 'suportecobragamesjr@gmail.com',
  defaultSeoDescription:
    'Jogue jogos online grátis direto no navegador sem baixar ou baixe jogos gratuitos para Android no Cobra Games Jr.',
  announcementEnabled: false,
  announcementText: '',
  defaultGameDisplayMode: 'responsive',
  maintenanceBannerEnabled: false,
};

export const SiteSettingsManager: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [settings, setSettings] = useState<SiteSettingsData>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [lastUpdatedBy, setLastUpdatedBy] = useState<string | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, 'site_settings', 'general'));
        if (snap.exists()) {
          const data = snap.data();
          setSettings({
            siteName: String(data.siteName || DEFAULT_SETTINGS.siteName),
            tagline: String(data.tagline || DEFAULT_SETTINGS.tagline),
            officialDomain: String(data.officialDomain || DEFAULT_SETTINGS.officialDomain),
            supportEmail: String(data.supportEmail || DEFAULT_SETTINGS.supportEmail),
            defaultSeoDescription: String(
              data.defaultSeoDescription || DEFAULT_SETTINGS.defaultSeoDescription
            ),
            announcementEnabled: Boolean(data.announcementEnabled),
            announcementText: String(data.announcementText || ''),
            defaultGameDisplayMode: String(
              data.defaultGameDisplayMode || DEFAULT_SETTINGS.defaultGameDisplayMode
            ),
            maintenanceBannerEnabled: Boolean(data.maintenanceBannerEnabled),
          });
          if (data.updatedBy) setLastUpdatedBy(String(data.updatedBy));
        }
      } catch (err: any) {
        console.warn('[SiteSettings] Não foi possível carregar site_settings/general:', err?.message);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || saving) return;

    const domainCheck = validateSafeUrl(settings.officialDomain, {
      required: true,
      allowRelative: false,
      fieldLabel: 'Domínio Oficial',
    });
    if (!domainCheck.valid) {
      toast.error(domainCheck.error || 'Domínio oficial inválido.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        siteName: settings.siteName.trim() || DEFAULT_SETTINGS.siteName,
        tagline: settings.tagline.trim(),
        officialDomain: domainCheck.normalized.replace(/\/+$/, ''),
        supportEmail: settings.supportEmail.trim(),
        defaultSeoDescription: settings.defaultSeoDescription.trim(),
        announcementEnabled: Boolean(settings.announcementEnabled),
        announcementText: settings.announcementText.trim(),
        defaultGameDisplayMode: settings.defaultGameDisplayMode || 'responsive',
        maintenanceBannerEnabled: Boolean(settings.maintenanceBannerEnabled),
        updatedBy: user?.email || 'admin',
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'site_settings', 'general'), payload, { merge: true });
      setLastUpdatedBy(payload.updatedBy);

      await LoggerService.log({
        category: 'database',
        level: 'info',
        message: 'Configurações gerais do site atualizadas.',
        details: { officialDomain: payload.officialDomain, siteName: payload.siteName },
        userEmail: auth.currentUser?.email,
      });

      toast.success('Configurações do site salvas no Firestore com sucesso!');
    } catch (err: any) {
      toast.error(getFriendlyFirestoreErrorMessage(err, 'Erro ao salvar configurações do site.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeCatalogCache = async () => {
    setClearingCache(true);
    try {
      await CatalogService.invalidateAllCaches();
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      await CatalogService.notifyServerCatalogInvalidation(token).catch(() => {});
      toast.success('Cache local e sincronização do catálogo público atualizados!');
    } catch {
      toast.error('Erro ao limpar cache do catálogo.');
    } finally {
      setClearingCache(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#0b1326] border border-slate-800 rounded-3xl p-8 flex items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
        <span className="text-xs font-bold uppercase tracking-wider">Carregando configurações do site...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* General Site Settings Form */}
      <form
        onSubmit={handleSave}
        className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-600/15 border border-blue-500/30 text-cyan-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Configurações Gerais do Site</h3>
              <p className="text-xs text-slate-400">
                Persistidas no Firestore em <span className="font-mono text-cyan-300">site_settings/general</span>.
              </p>
            </div>
          </div>
          {lastUpdatedBy && (
            <span className="text-[11px] font-mono text-slate-500">
              Última edição: {lastUpdatedBy}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Nome do Portal *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={settings.siteName}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Domínio Oficial *</label>
            <input
              type="url"
              required
              maxLength={200}
              value={settings.officialDomain}
              onChange={(e) => setSettings({ ...settings, officialDomain: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm font-mono text-cyan-300 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Subtítulo / Tagline</label>
            <input
              type="text"
              maxLength={240}
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">E-mail de Suporte Oficial</label>
            <input
              type="email"
              maxLength={160}
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Descrição SEO Padrão</label>
            <textarea
              rows={2}
              maxLength={400}
              value={settings.defaultSeoDescription}
              onChange={(e) => setSettings({ ...settings, defaultSeoDescription: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Modo de Exibição Padrão para Novos Jogos
            </label>
            <select
              value={settings.defaultGameDisplayMode}
              onChange={(e) => setSettings({ ...settings, defaultGameDisplayMode: e.target.value })}
              className="w-full bg-[#060b18] border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
            >
              <option value="responsive" className="bg-[#0b1326]">Responsivo (PC & Mobile)</option>
              <option value="landscape" className="bg-[#0b1326]">Paisagem 16:9</option>
              <option value="portrait" className="bg-[#0b1326]">Retrato 9:16</option>
            </select>
          </div>

          <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Megaphone className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Faixa de Aviso Global</div>
                <div className="text-[11px] text-slate-400">Registra aviso institucional no Firestore.</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.announcementEnabled}
              onChange={(e) => setSettings({ ...settings, announcementEnabled: e.target.checked })}
              className="w-5 h-5 rounded accent-cyan-500 cursor-pointer"
            />
          </div>

          {settings.announcementEnabled && (
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-cyan-300">Texto do Aviso</label>
              <input
                type="text"
                maxLength={300}
                value={settings.announcementText}
                onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                placeholder="Ex: Novos jogos adicionados toda semana!"
                className="w-full bg-[#060b18] border border-cyan-500/40 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            disabled={clearingCache}
            onClick={handlePurgeCatalogCache}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-cyan-400 ${clearingCache ? 'animate-spin' : ''}`} />
            <span>Forçar Sincronização de Cache Público</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-blue-600/25 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Salvando...' : 'Salvar Configurações'}</span>
          </button>
        </div>
      </form>

      {/* Administrative System Information Card */}
      <div className="bg-[#0b1326] border border-slate-800/90 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Informações Administrativas & Infraestrutura</h3>
              <p className="text-xs text-slate-400">Dados operacionais do ambiente Firebase e domínio de produção.</p>
            </div>
          </div>
          <a
            href="https://www.cobragamesjr.com.br/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300"
          >
            <span>Abrir Site Oficial</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-blue-400" />
              <span>Projeto Firebase</span>
            </div>
            <div className="font-mono font-bold text-white truncate">{firebaseAuthMeta.projectId}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500">Banco Firestore</div>
            <div className="font-mono text-cyan-300 truncate" title={firebaseAuthMeta.firestoreDatabaseId}>
              {firebaseAuthMeta.firestoreDatabaseId}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500">Storage Bucket</div>
            <div className="font-mono text-slate-200 truncate" title={firebaseAuthMeta.storageBucket}>
              {firebaseAuthMeta.storageBucket}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#060b18] border border-slate-800 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Proteção Ativa</span>
            </div>
            <div className="font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Google Auth + 2FA + Rules</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
