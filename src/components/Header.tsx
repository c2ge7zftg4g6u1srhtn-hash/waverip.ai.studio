import React from 'react';
import { Layers, Sliders, Music2, Globe, Keyboard, Sparkles } from 'lucide-react';
import { SupportedLanguage } from '../types';
import { LANGUAGE_OPTIONS, TranslationDictionary } from '../i18n/translations';

interface HeaderProps {
  activeTab: 'downloader' | 'queue' | 'playlists';
  setActiveTab: (tab: 'downloader' | 'queue' | 'playlists') => void;
  onOpenBatchModal: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  queueCount: number;
  activeCount: number;
  currentLanguage: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenBatchModal,
  onOpenSettings,
  onOpenShortcuts,
  queueCount,
  activeCount,
  currentLanguage,
  onChangeLanguage,
  t,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-slate-950/70 backdrop-blur-2xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
      {/* Specular hairline reflection on the top border */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark with Liquid Glow */}
        <div className="flex items-center gap-3 shrink-0 group">
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 via-rose-600 to-rose-700 flex items-center justify-center text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] border border-white/30 group-hover:shadow-[0_0_28px_rgba(244,63,94,0.6)] transition-all duration-300">
            <Music2 className="w-4 h-4" />
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <button
            onClick={() => setActiveTab('downloader')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-rose-400 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span>{t.brandName}</span>
          </button>
        </div>

        {/* Zone 2: Navigation Links with Liquid Active Pill */}
        <nav className="hidden md:flex items-center gap-2 text-sm font-medium p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-md">
          <button
            onClick={() => setActiveTab('downloader')}
            className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              activeTab === 'downloader'
                ? 'bg-white/10 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.15)] border border-white/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            {t.extractorTab}
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-white/10 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.15)] border border-white/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            <span>{t.queueTab}</span>
            {queueCount > 0 && (
              <span className="font-mono text-xs px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 tabular-nums">
                {activeCount > 0 ? `${activeCount}/${queueCount}` : queueCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('playlists')}
            className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              activeTab === 'playlists'
                ? 'bg-white/10 text-white font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.15)] border border-white/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            {t.playlistsTab}
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{t.settingsTab}</span>
          </button>
        </nav>

        {/* Zone 3: Language + Shortcuts + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Liquid Glass Language Selector */}
          <div className="relative flex items-center bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.16] rounded-xl px-2.5 py-1.5 text-slate-300 hover:text-white transition-all shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
            <Globe className="w-3.5 h-3.5 text-rose-400 mr-1.5 shrink-0" />
            <select
              value={currentLanguage}
              onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
              title="Select Language"
              className="bg-transparent text-xs text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                  {opt.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Keyboard Shortcuts Trigger */}
          <button
            type="button"
            onClick={onOpenShortcuts}
            title="Keyboard Shortcuts (?)"
            className="p-2 text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.16] rounded-xl transition-all cursor-pointer hidden sm:flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Primary Action Button */}
          <button
            onClick={onOpenBatchModal}
            className="liquid-btn-primary flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.batchPaste}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
