import React, { useState, useMemo } from 'react';
import {
  X,
  ListMusic,
  CheckSquare,
  Square,
  Search,
  PlusCircle,
  Clock,
  User,
  Music,
} from 'lucide-react';
import { AudioBitrate, AudioFormat, DownloadItem, MediaType, PlaylistData, VideoResolution } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlist: PlaylistData | null;
  onAddTracksToQueue: (
    tracks: Omit<
      DownloadItem,
      | 'status'
      | 'progress'
      | 'bytesDownloaded'
      | 'totalBytes'
      | 'currentSpeedBytesPerSec'
      | 'etaSeconds'
    >[]
  ) => void;
  defaultQuality: AudioBitrate;
  defaultFormat: AudioFormat;
  t: TranslationDictionary;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  playlist,
  onAddTracksToQueue,
  defaultQuality,
  defaultFormat,
  t,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [quality, setQuality] = useState<AudioBitrate>(defaultQuality);
  const [format, setFormat] = useState<AudioFormat>(defaultFormat);

  // Initialize selection and format defaults whenever a playlist opens
  React.useEffect(() => {
    if (playlist?.tracks) {
      setSelectedIds(new Set(playlist.tracks.map((t) => t.id)));
      setSearchQuery('');
      setQuality(defaultQuality);
      setFormat(defaultFormat);
    }
  }, [playlist, defaultQuality, defaultFormat]);

  const filteredTracks = useMemo(() => {
    if (!playlist) return [];
    if (!searchQuery.trim()) return playlist.tracks;
    const q = searchQuery.toLowerCase();
    return playlist.tracks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.channel.toLowerCase().includes(q)
    );
  }, [playlist, searchQuery]);

  if (!isOpen || !playlist) return null;

  const toggleTrack = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(playlist.tracks.map((t) => t.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleAdd = () => {
    const selectedTracks = playlist.tracks
      .filter((t) => selectedIds.has(t.id))
      .map((t) => ({
        ...t,
        quality,
        format,
        mediaType: (format === 'mp4' ? 'video' : 'audio') as MediaType,
      }));

    if (selectedTracks.length > 0) {
      onAddTracksToQueue(selectedTracks);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="liquid-glass relative w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <ListMusic className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t.playlistModalTitle}</h2>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{playlist.channel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{playlist.itemCount} tracks</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{playlist.totalDurationFormatted}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Playlist Hero Strip */}
        <div className="px-6 py-4 bg-slate-950/50 border-b border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700/60 shadow-md">
              <img
                src={playlist.thumbnailUrl}
                alt={playlist.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white line-clamp-1">{playlist.title}</h3>
              <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{playlist.description}</p>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="flex items-center gap-1">
                  <User className="w-3 h-3 text-slate-400" />
                  {playlist.channel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {playlist.totalDurationFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Bitrate and Format presets for this batch */}
          <div className="flex items-center gap-3 self-end sm:self-center">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Target Bitrate</label>
              <select
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value) as AudioBitrate)}
                className="py-1 px-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs font-mono cursor-pointer"
              >
                <option value={320}>320 kbps (Extreme HQ)</option>
                <option value={256}>256 kbps (High Fidelity)</option>
                <option value={192}>192 kbps (Standard)</option>
                <option value={128}>128 kbps (Fast)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as AudioFormat)}
                className="py-1 px-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs font-mono uppercase cursor-pointer"
              >
                <option value="mp3">MP3</option>
                <option value="mp4">MP4 (Video)</option>
                <option value="m4a">M4A</option>
                <option value="flac">FLAC</option>
                <option value="wav">WAV</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search & Selection Filter Bar */}
        <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between gap-4 text-xs">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tracks in playlist..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={selectAll}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Select All
            </button>
            <span className="text-slate-700">|</span>
            <button
              onClick={deselectAll}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Deselect All
            </button>
            <span className="text-slate-500 font-mono tabular-nums">
              ({selectedIds.size} / {playlist.tracks.length} selected)
            </span>
          </div>
        </div>

        {/* Tracks Table */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 p-2">
          {filteredTracks.map((track, idx) => {
            const isSelected = selectedIds.has(track.id);
            return (
              <div
                key={track.id}
                onClick={() => toggleTrack(track.id)}
                className={`flex items-center gap-3.5 px-4 py-2.5 rounded-xl transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800/50 hover:bg-slate-800/70'
                    : 'hover:bg-slate-900/60 opacity-60'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTrack(track.id);
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-600" />
                  )}
                </button>

                <span className="font-mono text-xs text-slate-500 tabular-nums w-6 text-right">
                  {idx + 1}
                </span>

                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-slate-700/50">
                  <img
                    src={track.thumbnailUrl}
                    alt={track.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{track.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">{track.channel}</p>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono text-slate-400 shrink-0">
                  <span className="tabular-nums">{track.durationFormatted}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-rose-400" />
            <span>
              Queueing as{' '}
              <strong className="text-white font-mono">{quality} kbps {format.toUpperCase()}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={selectedIds.size === 0}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer shadow-sm shadow-rose-950 active:scale-98"
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                Add {selectedIds.size} Selected Track{selectedIds.size === 1 ? '' : 's'} to Queue
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
