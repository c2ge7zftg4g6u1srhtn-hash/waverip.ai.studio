import React from 'react';
import {
  Download,
  Play,
  RotateCcw,
  Pause,
  Trash2,
  Tag,
  CheckCircle2,
  AlertCircle,
  Layers,
  Sparkles,
  ExternalLink,
  Video,
} from 'lucide-react';
import {
  AudioBitrate,
  AudioFormat,
  DownloadItem,
  PlatformType,
  VideoResolution,
} from '../types';
import {
  formatBytes,
  formatDuration,
  formatSpeed,
  buildFilename,
  getExtensionFromMime,
  triggerFileDownload,
} from '../utils/audioEngine';
import { TranslationDictionary } from '../i18n/translations';

interface QueueTableProps {
  items: DownloadItem[];
  onPlayPreview: (item: DownloadItem) => void;
  onEditTags: (item: DownloadItem) => void;
  onPauseItem: (id: string) => void;
  onResumeItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onChangeQuality: (id: string, quality: AudioBitrate) => void;
  onChangeResolution: (id: string, resolution: VideoResolution) => void;
  onChangeFormat: (id: string, format: AudioFormat) => void;
  outputNamingPattern: string;
  onLoadSampleBatch: () => void;
  onOpenBatchModal: () => void;
  t: TranslationDictionary;
}

const PLATFORM_CONFIG: Record<PlatformType, { label: string; color: string; dotColor: string; bg: string }> = {
  youtube: { label: 'YouTube', color: 'text-rose-400', dotColor: 'bg-rose-500', bg: 'bg-rose-500/10 border-rose-500/20' },
  spotify: { label: 'Spotify', color: 'text-emerald-400', dotColor: 'bg-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  soundcloud: { label: 'SoundCloud', color: 'text-amber-400', dotColor: 'bg-amber-500', bg: 'bg-amber-500/10 border-amber-500/20' },
  tiktok: { label: 'TikTok', color: 'text-cyan-400', dotColor: 'bg-cyan-500', bg: 'bg-cyan-500/10 border-cyan-500/20' },
  bandcamp: { label: 'Bandcamp', color: 'text-sky-400', dotColor: 'bg-sky-500', bg: 'bg-sky-500/10 border-sky-500/20' },
  generic: { label: 'Media', color: 'text-slate-400', dotColor: 'bg-slate-500', bg: 'bg-white/5 border-white/10' },
};

export const QueueTable: React.FC<QueueTableProps> = ({
  items,
  onPlayPreview,
  onEditTags,
  onPauseItem,
  onResumeItem,
  onRemoveItem,
  onChangeQuality,
  onChangeResolution,
  onChangeFormat,
  outputNamingPattern,
  onLoadSampleBatch,
  onOpenBatchModal,
  t,
}) => {
  if (items.length === 0) {
    return (
      <div className="liquid-glass relative overflow-hidden rounded-2xl p-12 text-center max-w-xl mx-auto my-8">
        {/* Specular highlight */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
        
        <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.12] text-rose-400 flex items-center justify-center mx-auto mb-4 shadow-[0_8px_24px_rgba(244,63,94,0.15)]">
          <Layers className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-white">{t.queueEmptyTitle}</h3>
        <p className="mt-2 text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
          {t.queueEmptyDesc}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onLoadSampleBatch}
            className="liquid-btn-primary w-full sm:w-auto px-5 py-2.5 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.loadSampleBatch}</span>
          </button>
          <button
            onClick={onOpenBatchModal}
            className="w-full sm:w-auto px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 text-xs font-medium rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
          >
            <Layers className="w-4 h-4 text-rose-400" />
            <span>{t.pasteMultipleLinks}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const isQueued = item.status === 'queued';
        const isDownloading = item.status === 'downloading';
        const isConverting = item.status === 'converting';
        const isCompleted = item.status === 'completed';
        const isPaused = item.status === 'paused';
        const isError = item.status === 'error';
        const isVideo = item.mediaType === 'video' || item.format === 'mp4';

        const platformInfo = PLATFORM_CONFIG[item.platform] || PLATFORM_CONFIG.generic;

        const handleSingleDownload = () => {
          const blob = item.videoBlob || item.audioBlob;
          if (blob) {
            const realExt = getExtensionFromMime(blob.type, isVideo ? 'mp4' : item.format);
            const filename = buildFilename(item.id3Tags, realExt, outputNamingPattern);
            triggerFileDownload(blob, filename);
          }
        };

        return (
          <div
            key={item.id}
            className="liquid-glass-interactive relative overflow-hidden rounded-2xl p-4 sm:p-4.5"
          >
            {/* Top specular hairline */}
            <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              {/* 1. Track Info (Thumbnail + Title + Channel + Platform) */}
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <span className="font-mono text-xs text-slate-500 tabular-nums w-4 text-right hidden sm:inline">
                  {index + 1}
                </span>

                <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-white/10 shadow-md">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {isVideo && (
                    <div className="absolute top-1 left-1 bg-black/80 backdrop-blur-xs rounded-md px-1.5 py-0.5 text-[9px] font-mono text-rose-400 font-bold border border-white/15 flex items-center gap-0.5">
                      <Video className="w-2.5 h-2.5" />
                      <span>MP4</span>
                    </div>
                  )}
                  {isCompleted && (
                    <button
                      onClick={() => onPlayPreview(item)}
                      title="Play Preview"
                      className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center text-white hover:bg-rose-600/80 transition-colors cursor-pointer group"
                    >
                      <Play className="w-5 h-5 ml-0.5 group-hover:scale-110 transition-transform" />
                    </button>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-white truncate max-w-md">
                      {item.title}
                    </h4>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Open Source Link"
                        className="text-slate-400 hover:text-rose-400 transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Clean unboxed metadata with · separator */}
                  <div className="flex items-center gap-2 text-[11px] text-slate-300 mt-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${platformInfo.bg} ${platformInfo.color}`}>
                      {platformInfo.label}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="truncate max-w-[130px] text-slate-300">{item.channel}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="font-mono tabular-nums text-slate-400">{item.durationFormatted}</span>
                    {item.playlistName && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-rose-400/90 truncate max-w-[140px]">
                          {item.playlistName}
                        </span>
                      </>
                    )}
                    {item.usedServerName && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400 truncate max-w-[140px]">
                          {item.usedServerName}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. Format & Quality / Resolution Selector */}
              <div className="flex items-center gap-2 shrink-0 text-xs">
                {isQueued ? (
                  <>
                    {isVideo ? (
                      <select
                        value={item.videoResolution || '1080p'}
                        onChange={(e) =>
                          onChangeResolution(item.id, e.target.value as VideoResolution)
                        }
                        className="py-1.5 px-2.5 bg-black/50 border border-white/10 rounded-xl text-slate-200 font-mono text-[11px] cursor-pointer focus:border-rose-500"
                      >
                        <option value="1080p" className="bg-slate-900">1080p</option>
                        <option value="720p" className="bg-slate-900">720p</option>
                        <option value="480p" className="bg-slate-900">480p</option>
                        <option value="360p" className="bg-slate-900">360p</option>
                      </select>
                    ) : (
                      <select
                        value={item.quality}
                        onChange={(e) =>
                          onChangeQuality(item.id, Number(e.target.value) as AudioBitrate)
                        }
                        className="py-1.5 px-2.5 bg-black/50 border border-white/10 rounded-xl text-slate-200 font-mono text-[11px] cursor-pointer focus:border-rose-500"
                      >
                        <option value={320} className="bg-slate-900">320k</option>
                        <option value={256} className="bg-slate-900">256k</option>
                        <option value={192} className="bg-slate-900">192k</option>
                        <option value={128} className="bg-slate-900">128k</option>
                        <option value={64} className="bg-slate-900">64k</option>
                      </select>
                    )}

                    <select
                      value={item.format}
                      onChange={(e) => onChangeFormat(item.id, e.target.value as AudioFormat)}
                      className="py-1.5 px-2.5 bg-black/50 border border-white/10 rounded-xl text-slate-200 font-mono uppercase text-[11px] cursor-pointer focus:border-rose-500"
                    >
                      <option value="mp3" className="bg-slate-900">MP3</option>
                      <option value="mp4" className="bg-slate-900">MP4 (Video)</option>
                      <option value="m4a" className="bg-slate-900">M4A</option>
                      <option value="flac" className="bg-slate-900">FLAC</option>
                      <option value="wav" className="bg-slate-900">WAV</option>
                    </select>
                  </>
                ) : (
                  <span className="font-mono text-slate-300 text-xs tabular-nums px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                    {isVideo ? `${item.videoResolution || '1080p'} MP4` : `${item.quality}k ${item.format.toUpperCase()}`}
                  </span>
                )}
              </div>

              {/* 3. Status, Speed, ETA & Liquid Shimmer Progress Bar */}
              <div className="w-full md:w-56 shrink-0 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium">
                    {isQueued && <span className="text-slate-400">{t.inQueue}</span>}
                    {isDownloading && (
                      <span className="text-rose-400 font-mono tabular-nums font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                        {t.downloading} {formatSpeed(item.currentSpeedBytesPerSec)}
                      </span>
                    )}
                    {isConverting && (
                      <span className="text-amber-400 font-medium">
                        {isVideo ? t.encodingVideo : t.encodingAudio}
                      </span>
                    )}
                    {isCompleted && (
                      <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.ready} ({formatBytes(item.totalBytes)})</span>
                      </span>
                    )}
                    {isPaused && <span className="text-amber-400">{t.paused}</span>}
                    {isError && (
                      <span
                        className="text-rose-400 flex items-center gap-1"
                        title={item.errorMessage || t.failed}
                      >
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[160px]">{item.errorMessage || t.failed}</span>
                      </span>
                    )}
                  </span>

                  {isDownloading && item.etaSeconds > 0 && (
                    <span className="text-slate-400 font-mono tabular-nums">
                      {t.eta} {formatDuration(item.etaSeconds)}
                    </span>
                  )}
                  {isQueued && (
                    <span className="text-slate-400 font-mono tabular-nums">
                      ~{formatBytes(item.totalBytes)}
                    </span>
                  )}
                </div>

                {/* Liquid Shimmer Progress Bar */}
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-white/[0.08] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
                  <div
                    className={`h-full transition-all duration-200 rounded-full ${
                      isCompleted
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                        : isDownloading
                        ? 'liquid-shimmer-bar shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                        : isConverting
                        ? 'bg-gradient-to-r from-amber-500 to-orange-400 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                        : isPaused
                        ? 'bg-amber-600'
                        : isError
                        ? 'bg-rose-600'
                        : 'bg-rose-600'
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>

              {/* 4. Row Action Controls */}
              <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                {/* ID3 Tag Editor */}
                <button
                  type="button"
                  onClick={() => onEditTags(item)}
                  title="Edit Metadata"
                  className="p-2 text-slate-400 hover:text-white rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                >
                  <Tag className="w-4 h-4" />
                </button>

                {/* Play preview */}
                {isCompleted && (
                  <button
                    type="button"
                    onClick={() => onPlayPreview(item)}
                    title="Preview"
                    className="p-2 text-slate-300 hover:text-rose-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                )}

                {/* Single file download */}
                {isCompleted && (
                  <button
                    type="button"
                    onClick={handleSingleDownload}
                    title="Download File"
                    className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_4px_14px_rgba(16,185,129,0.3),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-white/20 active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.save}</span>
                  </button>
                )}

                {/* Pause / Resume */}
                {(isDownloading || isConverting) && (
                  <button
                    type="button"
                    onClick={() => onPauseItem(item.id)}
                    title={t.pause}
                    className="p-2 text-slate-400 hover:text-amber-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                )}

                {isPaused && (
                  <button
                    type="button"
                    onClick={() => onResumeItem(item.id)}
                    title={t.resume}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}

                {isError && (
                  <button
                    type="button"
                    onClick={() => onResumeItem(item.id)}
                    title={t.retry}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  title={t.remove}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
