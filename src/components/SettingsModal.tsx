import React, { useState } from 'react';
import {
  X,
  Sliders,
  HardDrive,
  Download,
  Cpu,
  Tag,
  Globe,
  Server,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  AppSettings,
  AudioBitrate,
  DownloadSpeedLimit,
  ServerRuntimeState,
  VideoResolution,
} from '../types';
import { SPEED_LIMIT_OPTIONS } from '../hooks/useDownloadQueue';
import { LANGUAGE_OPTIONS, TranslationDictionary } from '../i18n/translations';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
  serverStates: Record<string, ServerRuntimeState>;
  activeServerId: string;
  isCheckingServers: boolean;
  onCheckServerHealth: (serverId?: string) => void;
  onAddServer: (input: { name: string; url: string; type: 'cobalt' | 'generic-json' }) => {
    ok: boolean;
    error?: string;
  };
  onRemoveServer: (id: string) => void;
  onToggleServer: (id: string) => void;
  onMoveServer: (id: string, direction: 'up' | 'down') => void;
  onResetServers: () => void;
  onToggleAutoFailover: (enabled: boolean) => void;
  t: TranslationDictionary;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  serverStates,
  activeServerId,
  isCheckingServers,
  onCheckServerHealth,
  onAddServer,
  onRemoveServer,
  onToggleServer,
  onMoveServer,
  onResetServers,
  onToggleAutoFailover,
  t,
}) => {
  const [newServerName, setNewServerName] = useState('');
  const [newServerUrl, setNewServerUrl] = useState('');
  const [newServerType, setNewServerType] = useState<'cobalt' | 'generic-json'>('cobalt');
  const [serverError, setServerError] = useState<string | null>(null);

  if (!isOpen) return null;

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onSaveSettings({
      ...settings,
      [key]: value,
    });
  };

  const sortedServers = settings.servers.slice().sort((a, b) => a.priority - b.priority);

  const handleAddServerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const res = onAddServer({
      name: newServerName,
      url: newServerUrl,
      type: newServerType,
    });
    if (res.ok) {
      setNewServerName('');
      setNewServerUrl('');
    } else if (res.error) {
      setServerError(res.error);
    }
  };

  const statusMeta = (state?: ServerRuntimeState) => {
    switch (state?.status) {
      case 'online':
        return {
          label: state.latencyMs ? `${t.serverOnline} · ${state.latencyMs}ms` : t.serverOnline,
          dot: 'bg-emerald-400',
          text: 'text-emerald-400',
        };
      case 'degraded':
        return {
          label: state.latencyMs ? `${t.serverDegraded} · ${state.latencyMs}ms` : t.serverDegraded,
          dot: 'bg-amber-400',
          text: 'text-amber-400',
        };
      case 'offline':
        return {
          label: state.lastError ? `${t.serverOffline} (${state.lastError})` : t.serverOffline,
          dot: 'bg-rose-500',
          text: 'text-rose-400',
        };
      default:
        return {
          label: t.serverUnknown,
          dot: 'bg-slate-500',
          text: 'text-slate-400',
        };
    }
  };

  const typeLabel = (type: string) => {
    if (type === 'cobalt') return 'Cobalt API';
    if (type === 'generic-json') return 'JSON API';
    if (type === 'metadata-oembed') return 'oEmbed';
    return 'Local';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="liquid-glass relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t.preferencesTitle}</h2>
              <p className="text-xs text-slate-400">{t.preferencesDesc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {/* 1. Download Servers & Automatic Failover */}
          <div id="settings-servers-section" className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-rose-400" />
                  <span>{t.serversTitle}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{t.serversDesc}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onCheckServerHealth()}
                  disabled={isCheckingServers}
                  className="px-2.5 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] rounded-lg text-[11px] font-medium text-slate-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 text-rose-400 ${isCheckingServers ? 'animate-spin' : ''}`} />
                  <span>{isCheckingServers ? t.checkingServers : t.checkAllServers}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetServers}
                  title={t.resetDefaults}
                  className="p-1.5 bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Auto-failover toggle */}
            <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-950/70 border border-white/[0.08]">
              <div>
                <p className="font-medium text-white">{t.autoFailoverLabel}</p>
                <p className="text-[11px] text-slate-400">{t.autoFailoverDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoFailover}
                onChange={(e) => onToggleAutoFailover(e.target.checked)}
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer shrink-0"
              />
            </div>

            {/* Ordered Server List */}
            <div className="space-y-1.5">
              {sortedServers.map((srv, idx) => {
                const st = statusMeta(serverStates[srv.id]);
                const isActive = activeServerId === srv.id && srv.enabled;
                return (
                  <div
                    key={srv.id}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-colors ${
                      srv.enabled
                        ? isActive
                          ? 'bg-emerald-500/[0.06] border-emerald-500/30'
                          : 'bg-slate-950/60 border-white/[0.08]'
                        : 'bg-slate-950/30 border-white/[0.04] opacity-55'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={srv.enabled}
                      onChange={() => onToggleServer(srv.id)}
                      className="w-3.5 h-3.5 accent-rose-600 rounded cursor-pointer shrink-0"
                      title={srv.enabled ? 'Disable server' : 'Enable server'}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white truncate">{srv.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                          {typeLabel(srv.type)}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                        <span className="font-mono text-slate-500 truncate max-w-[230px]">
                          {srv.url}
                        </span>
                        <span aria-hidden="true" className="text-slate-700">·</span>
                        <span className={`inline-flex items-center gap-1 font-mono ${st.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCheckServerHealth(srv.id)}
                        disabled={isCheckingServers}
                        title="Test server"
                        className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/[0.08] cursor-pointer disabled:opacity-40"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveServer(srv.id, 'up')}
                        disabled={idx === 0}
                        title="Move up"
                        className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/[0.08] cursor-pointer disabled:opacity-25"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveServer(srv.id, 'down')}
                        disabled={idx === sortedServers.length - 1}
                        title="Move down"
                        className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/[0.08] cursor-pointer disabled:opacity-25"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      {!srv.isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => onRemoveServer(srv.id)}
                          title="Remove server"
                          className="p-1 text-slate-400 hover:text-rose-400 rounded hover:bg-white/[0.08] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Server Form */}
            <form
              onSubmit={handleAddServerSubmit}
              className="p-3 rounded-xl bg-slate-950/60 border border-white/[0.08] space-y-2"
            >
              <p className="text-[11px] font-semibold text-slate-200">{t.addServerTitle}</p>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newServerName}
                  onChange={(e) => {
                    setNewServerName(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  placeholder={t.serverNamePlaceholder}
                  className="sm:col-span-4 py-1.5 px-2.5 bg-black/40 border border-white/[0.1] rounded-lg text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-rose-500"
                />
                <input
                  type="text"
                  value={newServerUrl}
                  onChange={(e) => {
                    setNewServerUrl(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  placeholder={t.serverUrlPlaceholder}
                  className="sm:col-span-5 py-1.5 px-2.5 bg-black/40 border border-white/[0.1] rounded-lg text-slate-200 placeholder-slate-500 font-mono text-xs focus:outline-none focus:border-rose-500"
                />
                <select
                  value={newServerType}
                  onChange={(e) => setNewServerType(e.target.value as 'cobalt' | 'generic-json')}
                  className="sm:col-span-3 py-1.5 px-2 bg-black/40 border border-white/[0.1] rounded-lg text-slate-200 text-xs focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="cobalt" className="bg-slate-900">Cobalt API</option>
                  <option value="generic-json" className="bg-slate-900">JSON API</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-rose-400 min-h-[16px]">
                  {serverError || ''}
                </span>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addServerBtn}</span>
                </button>
              </div>
            </form>
          </div>

          {/* 2. Language Selection */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-rose-400" />
              <span>{t.language} / Interface Language</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('language', opt.id)}
                  className={`py-2 px-3 text-center rounded-lg border transition-colors cursor-pointer text-xs ${
                    settings.language === opt.id
                      ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="block font-medium">{opt.nativeName}</span>
                  <span className="text-[10px] text-slate-500">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Audio & Video Encoding Defaults */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-rose-400" />
              <span>{t.encodingDefaults}</span>
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1.5">{t.qualityLabel}</label>
                <select
                  value={settings.defaultQuality}
                  onChange={(e) => update('defaultQuality', Number(e.target.value) as AudioBitrate)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono text-xs cursor-pointer focus:border-rose-500"
                >
                  <option value={320}>320 kbps (Extreme Master)</option>
                  <option value={256}>256 kbps (High Fidelity)</option>
                  <option value={192}>192 kbps (Standard High)</option>
                  <option value={128}>128 kbps (Fast / Balanced)</option>
                  <option value={64}>64 kbps (Voice / Low Data)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">{t.videoResLabel}</label>
                <select
                  value={settings.defaultVideoResolution}
                  onChange={(e) => update('defaultVideoResolution', e.target.value as VideoResolution)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono text-xs cursor-pointer focus:border-rose-500"
                >
                  <option value="1080p">1080p Full HD</option>
                  <option value="720p">720p HD</option>
                  <option value="480p">480p Standard</option>
                  <option value="360p">360p Mobile</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4. Download Speed Limit */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-rose-400" />
              <span>{t.bandwidthThrottle}</span>
            </h3>

            <div>
              <label className="block text-slate-400 mb-1.5">{t.downloadSpeedLabel}</label>
              <select
                value={settings.speedLimit}
                onChange={(e) => update('speedLimit', e.target.value as DownloadSpeedLimit)}
                className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono text-xs cursor-pointer focus:border-rose-500"
              >
                {SPEED_LIMIT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} — {opt.description}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 5. Concurrency Workers */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-rose-400" />
              <span>{t.concurrencyWorkers}</span>
            </h3>

            <div>
              <label className="block text-slate-400 mb-1.5">
                Simultaneous Conversions ({settings.maxConcurrent} {t.activeWorkers})
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((slots) => (
                  <button
                    key={slots}
                    type="button"
                    onClick={() => update('maxConcurrent', slots)}
                    className={`py-2 text-center rounded-lg border font-mono transition-colors cursor-pointer ${
                      settings.maxConcurrent === slots
                        ? 'bg-rose-600 border-rose-500 text-white font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {slots} {slots === 1 ? 'Task' : 'Tasks'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 6. Output Naming Pattern & ID3 Tags */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-rose-400" />
              <span>{t.namingAndMetadata}</span>
            </h3>

            <div>
              <label className="block text-slate-400 mb-1.5">Filename Template</label>
              <input
                type="text"
                value={settings.outputNamingPattern}
                onChange={(e) => update('outputNamingPattern', e.target.value)}
                placeholder="{artist} - {title}"
                className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono text-xs focus:border-rose-500"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Variables: {'{artist}'}, {'{title}'}, {'{album}'}
              </p>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="font-medium text-white">Embed ID3 Tags & Cover Artwork</p>
                <p className="text-[11px] text-slate-500">{t.embedTagsDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings.embedCoverArt}
                onChange={(e) => update('embedCoverArt', e.target.checked)}
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="font-medium text-white">Normalize Audio Volume</p>
                <p className="text-[11px] text-slate-500">{t.normalizeDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings.normalizeAudio}
                onChange={(e) => update('normalizeAudio', e.target.checked)}
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="font-medium text-white">Automatic Browser Download</p>
                <p className="text-[11px] text-slate-500">{t.autoDownloadDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoDownloadOnFinish}
                onChange={(e) => update('autoDownloadOnFinish', e.target.checked)}
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-sm shadow-rose-950"
          >
            {t.savePreferences}
          </button>
        </div>
      </div>
    </div>
  );
};

