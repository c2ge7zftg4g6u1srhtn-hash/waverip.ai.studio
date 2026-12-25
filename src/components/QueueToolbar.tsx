import React from 'react';
import {
  Play,
  Pause,
  Trash2,
  Archive,
  Gauge,
  SlidersHorizontal,
  Loader2,
  Zap,
} from 'lucide-react';
import { AudioBitrate, DownloadItem, DownloadSpeedLimit } from '../types';
import { formatBytes, formatSpeed } from '../utils/audioEngine';
import { SPEED_LIMIT_OPTIONS } from '../hooks/useDownloadQueue';
import { TranslationDictionary } from '../i18n/translations';

interface QueueToolbarProps {
  items: DownloadItem[];
  isQueueActive: boolean;
  isZipping: boolean;
  zipProgress: number;
  onStartAll: () => void;
  onPauseAll: () => void;
  onClearCompleted: () => void;
  onExportZip: () => void;
  currentSpeedLimit: DownloadSpeedLimit;
  onChangeSpeedLimit: (s: DownloadSpeedLimit) => void;
  currentBitrate: AudioBitrate;
  onChangeBitrate: (b: AudioBitrate) => void;
  t: TranslationDictionary;
}

export const QueueToolbar: React.FC<QueueToolbarProps> = ({
  items,
  isQueueActive,
  isZipping,
  zipProgress,
  onStartAll,
  onPauseAll,
  onClearCompleted,
  onExportZip,
  currentSpeedLimit,
  onChangeSpeedLimit,
  currentBitrate,
  onChangeBitrate,
  t,
}) => {
  const completedCount = items.filter((i) => i.status === 'completed').length;
  const activeCount = items.filter((i) => i.status === 'downloading' || i.status === 'converting').length;
  const queuedCount = items.filter((i) => i.status === 'queued').length;
  const resumableCount = items.filter((i) => i.status === 'paused' || i.status === 'error' || i.status === 'queued').length;
  const totalBytesDownloaded = items.reduce((acc, i) => acc + i.bytesDownloaded, 0);

  const totalCurrentSpeed = items
    .filter((i) => i.status === 'downloading')
    .reduce((acc, i) => acc + i.currentSpeedBytesPerSec, 0);

  return (
    <div className="liquid-glass relative overflow-hidden rounded-2xl p-4 sm:p-5 mb-6">
      {/* Top specular hairline */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Left: Queue Live Metrics with Glass Pills */}
        <div className="flex items-center gap-3 flex-wrap text-xs text-slate-300">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <span className="text-slate-400">Total:</span>
            <span className="font-mono tabular-nums text-white font-bold">
              {items.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/[0.08] border border-rose-500/20 text-rose-300">
            <span className="text-rose-400">{t.inQueue}:</span>
            <span className="font-mono tabular-nums font-bold">
              {activeCount + queuedCount}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/20 text-emerald-300">
            <span className="text-emerald-400">{t.ready}:</span>
            <span className="font-mono tabular-nums font-bold">
              {completedCount}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <span className="text-slate-400">{t.totalTransferred}</span>
            <span className="font-mono tabular-nums text-slate-200">
              {formatBytes(totalBytesDownloaded)}
            </span>
          </div>

          {activeCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-rose-500/20 to-pink-500/20 border border-rose-500/30 text-rose-300 animate-pulse">
              <Zap className="w-3.5 h-3.5 text-rose-400" />
              <span>{t.liveSpeed}</span>
              <span className="font-mono tabular-nums font-bold text-white">
                {formatSpeed(totalCurrentSpeed)}
              </span>
            </div>
          )}
        </div>

        {/* Right: Quick Batch Controls & Presets */}
        <div className="flex items-center gap-2.5 flex-wrap self-stretch lg:self-auto justify-end">
          {/* Quick Bitrate Switch for Queued Items */}
          <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-xl border border-white/[0.08] text-xs">
            <SlidersHorizontal className="w-3 h-3 text-rose-400" />
            <select
              value={currentBitrate}
              onChange={(e) => onChangeBitrate(Number(e.target.value) as AudioBitrate)}
              title="Apply bitrate to queued items"
              className="bg-transparent text-slate-200 font-mono text-xs focus:outline-none cursor-pointer"
            >
              <option value={320} className="bg-slate-900">320k Master</option>
              <option value={256} className="bg-slate-900">256k HQ</option>
              <option value={192} className="bg-slate-900">192k Standard</option>
              <option value={128} className="bg-slate-900">128k Fast</option>
            </select>
          </div>

          {/* Quick Speed Limit Switch */}
          <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-xl border border-white/[0.08] text-xs">
            <Gauge className="w-3 h-3 text-rose-400" />
            <select
              value={currentSpeedLimit}
              onChange={(e) => onChangeSpeedLimit(e.target.value as DownloadSpeedLimit)}
              title="Download speed throttle"
              className="bg-transparent text-slate-200 font-mono text-xs focus:outline-none cursor-pointer"
            >
              {SPEED_LIMIT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-slate-900">
                  {opt.label.split(' ')[0]} {opt.label.split(' ')[1] || ''}
                </option>
              ))}
            </select>
          </div>

          {/* Start / Pause All */}
          {isQueueActive ? (
            <button
              onClick={onPauseAll}
              disabled={activeCount === 0 && queuedCount === 0}
              className="px-3.5 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] disabled:opacity-40 disabled:pointer-events-none text-slate-200 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.pause}</span>
            </button>
          ) : (
            <button
              onClick={onStartAll}
              disabled={resumableCount === 0}
              className="liquid-btn-primary px-3.5 py-1.5 disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t.resume}</span>
            </button>
          )}

          {/* Download all as ZIP */}
          <button
            onClick={onExportZip}
            disabled={completedCount === 0 || isZipping}
            className="px-3.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-white border border-rose-500/30 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_4px_16px_rgba(244,63,94,0.15)]"
          >
            {isZipping ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                <span className="font-mono tabular-nums">{zipProgress}% ZIP</span>
              </>
            ) : (
              <>
                <Archive className="w-3.5 h-3.5 text-rose-400" />
                <span>{t.downloadAllZip}</span>
              </>
            )}
          </button>

          {/* Clear completed */}
          {completedCount > 0 && (
            <button
              onClick={onClearCompleted}
              title={t.clearCompleted}
              className="p-2 text-slate-400 hover:text-rose-400 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
