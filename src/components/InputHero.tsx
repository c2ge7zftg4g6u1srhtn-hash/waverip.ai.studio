import React, { useState } from 'react';
import {
  Download,
  Link as LinkIcon,
  Clipboard,
  Gauge,
  SlidersHorizontal,
  FolderPlus,
  Loader2,
  Video,
  Music,
  Monitor,
  Server,
} from 'lucide-react';
import {
  AudioBitrate,
  AudioFormat,
  DownloadSpeedLimit,
  MediaType,
  VideoResolution,
} from '../types';
import { SPEED_LIMIT_OPTIONS } from '../hooks/useDownloadQueue';
import { TranslationDictionary } from '../i18n/translations';

interface InputHeroProps {
  onResolveUrl: (url: string, mediaType: MediaType, resolution: VideoResolution) => Promise<boolean>;
  isLoading: boolean;
  selectedQuality: AudioBitrate;
  onChangeQuality: (q: AudioBitrate) => void;
  selectedFormat: AudioFormat;
  onChangeFormat: (f: AudioFormat) => void;
  selectedSpeed: DownloadSpeedLimit;
  onChangeSpeed: (s: DownloadSpeedLimit) => void;
  mediaType: MediaType;
  onChangeMediaType: (type: MediaType) => void;
  videoResolution: VideoResolution;
  onChangeVideoResolution: (res: VideoResolution) => void;
  onOpenBatchModal: () => void;
  onSelectSamplePlaylist: (id: string) => void;
  activeServerName?: string;
  onOpenServers?: () => void;
  t: TranslationDictionary;
}

export const InputHero: React.FC<InputHeroProps> = ({
  onResolveUrl,
  isLoading,
  selectedQuality,
  onChangeQuality,
  selectedFormat,
  onChangeFormat,
  selectedSpeed,
  onChangeSpeed,
  mediaType,
  onChangeMediaType,
  videoResolution,
  onChangeVideoResolution,
  onOpenBatchModal,
  onSelectSamplePlaylist,
  activeServerName,
  onOpenServers,
  t,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setErrorNotice(null);
    try {
      const ok = await onResolveUrl(urlInput.trim(), mediaType, videoResolution);
      if (ok) {
        setUrlInput('');
      } else {
        setErrorNotice('Could not extract metadata for this URL. Please verify the link.');
      }
    } catch (err: unknown) {
      setErrorNotice(
        err instanceof Error
          ? err.message
          : 'Could not extract metadata for this URL. Please verify the link.'
      );
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setErrorNotice(null);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto pt-6 pb-10 px-4">
      {/* Title & Kicker with Ambient Glow */}
      <div className="text-center mb-7 relative">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {t.heroTitle}
        </h1>
        <p className="mt-3 text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {t.heroSubtitle}
        </p>

        {/* Supported Platforms Strip in Liquid Glass Badges */}
        <div className="mt-5 flex items-center justify-center gap-2.5 flex-wrap text-xs">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-md text-rose-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-transform hover:scale-105">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
            YouTube & Shorts
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-md text-emerald-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-transform hover:scale-105">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            Spotify
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-md text-amber-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-transform hover:scale-105">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
            SoundCloud
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-md text-cyan-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] transition-transform hover:scale-105">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
            TikTok
          </span>
        </div>
      </div>

      {/* Main Extractor Liquid Glass Card */}
      <div className="liquid-glass relative overflow-hidden rounded-2xl p-5 sm:p-6 transition-all duration-300">
        {/* Specular hairline top rim highlight */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Subtle interior fluid light caustics */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Media Mode Segmented Switch: MP3 Audio vs MP4 Video */}
        <div className="relative z-10 flex items-center justify-between mb-4">
          <div className="flex items-center gap-1 p-1 bg-black/40 rounded-xl border border-white/[0.08] backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                onChangeMediaType('audio');
                if (selectedFormat === 'mp4') onChangeFormat('mp3');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
                mediaType === 'audio'
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-[0_4px_16px_rgba(244,63,94,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-white/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{t.audioMode}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeMediaType('video');
                onChangeFormat('mp4');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
                mediaType === 'video'
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-[0_4px_16px_rgba(244,63,94,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-white/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>{t.videoMode}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-end">
            {onOpenServers && activeServerName && (
              <button
                type="button"
                onClick={onOpenServers}
                title={t.manageServers}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] text-slate-300 hover:text-white transition-all cursor-pointer"
              >
                <Server className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="max-w-[140px] truncate">{activeServerName}</span>
              </button>
            )}
            <span className="text-[11px] text-slate-400 font-mono hidden sm:flex items-center gap-1.5">
              <span>{t.shortcuts}:</span>
              <kbd className="px-1.5 py-0.5 bg-white/[0.06] border border-white/10 rounded text-slate-200 text-[10px]">⌘K</kbd>
            </span>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="relative z-10 flex flex-col sm:flex-row items-stretch gap-3">
          <div className="relative flex-1 group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-rose-400 transition-colors">
              <LinkIcon className="w-4 h-4" />
            </div>
            <input
              id="main-url-input"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (errorNotice) setErrorNotice(null);
              }}
              placeholder={t.urlPlaceholder}
              className="liquid-glass-input w-full pl-10 pr-24 py-3.5 text-sm rounded-xl text-white placeholder-slate-400 focus:outline-none transition-all font-sans"
              disabled={isLoading}
            />
            {/* Quick paste button inside input */}
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
              <button
                type="button"
                onClick={handlePasteClipboard}
                title="Paste from clipboard"
                className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-lg transition-all flex items-center gap-1 cursor-pointer"
              >
                <Clipboard className="w-3 h-3" />
                <span className="hidden sm:inline">{t.pasteBtn}</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !urlInput.trim()}
            className="liquid-btn-primary px-7 py-3.5 disabled:opacity-50 disabled:pointer-events-none text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.resolving}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{t.extractBtn}</span>
              </>
            )}
          </button>
        </form>

        {errorNotice && (
          <div className="mt-3 text-xs text-rose-400 font-medium px-1 flex items-center gap-1.5">
            <span>•</span>
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Toolbar: Bitrate / Resolution & Speed Limits */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {/* Quality or Resolution Option */}
          {mediaType === 'audio' ? (
            <div>
              <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-rose-400" />
                <span>{t.qualityLabel}</span>
              </div>
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/[0.08]">
                {([320, 256, 192, 128] as AudioBitrate[]).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => onChangeQuality(br)}
                    className={`flex-1 py-1.5 px-2 text-center font-mono tabular-nums rounded-lg transition-all cursor-pointer ${
                      selectedQuality === br
                        ? 'bg-rose-600 text-white font-semibold shadow-[0_2px_8px_rgba(244,63,94,0.4)] border border-white/20'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {br}k
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1.5">
                <Monitor className="w-3.5 h-3.5 text-rose-400" />
                <span>{t.videoResLabel}</span>
              </div>
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/[0.08]">
                {(['1080p', '720p', '480p', '360p'] as VideoResolution[]).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => onChangeVideoResolution(res)}
                    className={`flex-1 py-1.5 px-1.5 text-center font-mono text-xs tabular-nums rounded-lg transition-all cursor-pointer ${
                      videoResolution === res
                        ? 'bg-rose-600 text-white font-semibold shadow-[0_2px_8px_rgba(244,63,94,0.4)] border border-white/20'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Download Speed Throttle */}
          <div>
            <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1.5">
              <Gauge className="w-3.5 h-3.5 text-rose-400" />
              <span>{t.downloadSpeedLabel}</span>
            </div>
            <select
              value={selectedSpeed}
              onChange={(e) => onChangeSpeed(e.target.value as DownloadSpeedLimit)}
              className="w-full py-2 px-3 bg-black/40 border border-white/[0.08] rounded-xl text-slate-200 focus:outline-none focus:border-rose-500 font-mono text-xs cursor-pointer shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]"
            >
              {SPEED_LIMIT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Container Format */}
          <div>
            <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1.5">
              <Music className="w-3.5 h-3.5 text-rose-400" />
              <span>{t.formatLabel}</span>
            </div>
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/[0.08]">
              {(mediaType === 'video'
                ? (['mp4'] as AudioFormat[])
                : (['mp3', 'm4a', 'flac', 'wav'] as AudioFormat[])
              ).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onChangeFormat(fmt)}
                  className={`flex-1 py-1.5 px-2 text-center font-mono uppercase text-xs rounded-lg transition-all cursor-pointer ${
                    selectedFormat === fmt
                      ? 'bg-white/15 text-white font-semibold border border-white/20 shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Presets and batch button */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-slate-400">{t.quickTest}</span>
          <button
            onClick={() => onSelectSamplePlaylist('spotify-top-hits-2026')}
            className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-emerald-400 hover:text-emerald-300 border border-white/[0.08] hover:border-emerald-500/30 rounded-xl transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]"
          >
            Spotify Hits (6 Tracks)
          </button>
          <button
            onClick={() => onSelectSamplePlaylist('soundcloud-underground-chill')}
            className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-amber-400 hover:text-amber-300 border border-white/[0.08] hover:border-amber-500/30 rounded-xl transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]"
          >
            SoundCloud Beats (5 Tracks)
          </button>
          <button
            onClick={() => onSelectSamplePlaylist('PLlofi-chill-study')}
            className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-rose-400 hover:text-rose-300 border border-white/[0.08] hover:border-rose-500/30 rounded-xl transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]"
          >
            YouTube Lofi (6 Tracks)
          </button>
        </div>

        <button
          onClick={onOpenBatchModal}
          className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 font-medium transition-colors cursor-pointer px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span>{t.pasteMultipleLinks}</span>
        </button>
      </div>
    </div>
  );
};
