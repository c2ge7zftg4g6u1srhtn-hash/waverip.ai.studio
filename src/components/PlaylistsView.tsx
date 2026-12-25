import React, { useState } from 'react';
import {
  ListMusic,
  ArrowRight,
  Sparkles,
  Link as LinkIcon,
  FolderArchive,
  CheckCircle,
  Layers,
} from 'lucide-react';
import { MediaType, PlaylistData, VideoResolution } from '../types';
import { CURATED_COLLECTIONS } from '../services/mediaParser';
import { TranslationDictionary } from '../i18n/translations';

interface PlaylistsViewProps {
  onOpenPlaylistModal: (playlist: PlaylistData) => void;
  onResolveUrl: (url: string, mediaType: MediaType, resolution: VideoResolution) => Promise<boolean>;
  isLoading: boolean;
  t: TranslationDictionary;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  onOpenPlaylistModal,
  onResolveUrl,
  isLoading,
  t,
}) => {
  const [customPlaylistUrl, setCustomPlaylistUrl] = useState('');

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPlaylistUrl.trim()) return;
    try {
      const ok = await onResolveUrl(customPlaylistUrl.trim(), 'audio', '1080p');
      if (ok) setCustomPlaylistUrl('');
    } catch {
      // Toast error is already shown by App
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-4 space-y-10">
      {/* Header section */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {t.playlistModalTitle} & Multi-Platform Collections
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Download entire albums and discographies from Spotify, YouTube, and SoundCloud. Select individual tracks or export
          the whole playlist packaged as high-bitrate MP3 or MP4 video in one ZIP file.
        </p>
      </div>

      {/* Playlist Link Resolver Liquid Glass Card */}
      <div className="liquid-glass relative overflow-hidden rounded-2xl p-6 shadow-xl">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
          <LinkIcon className="w-4 h-4 text-rose-400" />
          <span>Import Playlist from YouTube, Spotify, or SoundCloud</span>
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Paste any playlist URL containing <code className="text-rose-400 font-mono">list=...</code>, Spotify <code className="text-emerald-400 font-mono">/playlist/</code>, or SoundCloud <code className="text-amber-400 font-mono">/sets/</code>
        </p>

        <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={customPlaylistUrl}
            onChange={(e) => setCustomPlaylistUrl(e.target.value)}
            placeholder="https://open.spotify.com/playlist/... or https://youtube.com/playlist?list=..."
            className="liquid-glass-input flex-1 px-4 py-3 rounded-xl text-white text-xs font-mono placeholder-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !customPlaylistUrl.trim()}
            className="liquid-btn-primary px-6 py-3 disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-950"
          >
            <ListMusic className="w-4 h-4" />
            <span>Load Collection</span>
          </button>
        </form>
      </div>

      {/* Curated Playlists Showcase */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-400" />
            <span>Featured Multi-Platform Albums</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {CURATED_COLLECTIONS.length} Ready-to-Rip Collections
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CURATED_COLLECTIONS.map((pl) => {
            const platformBadgeColor =
              pl.platform === 'spotify'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : pl.platform === 'soundcloud'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/30';

            return (
              <div
                key={pl.id}
                className="liquid-glass-interactive relative overflow-hidden rounded-2xl flex flex-col group shadow-lg"
              >
                {/* Specular hairline top rim */}
                <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

                {/* Cover Image */}
                <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                  <img
                    src={pl.thumbnailUrl}
                    alt={pl.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg border backdrop-blur-md shadow-sm ${platformBadgeColor}`}>
                      {pl.platform}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="font-mono tabular-nums bg-black/60 px-2 py-0.5 rounded-lg backdrop-blur-md border border-white/10">
                      {pl.itemCount} Tracks
                    </span>
                    <span className="font-mono tabular-nums bg-black/60 px-2 py-0.5 rounded-lg backdrop-blur-md border border-white/10">
                      {pl.totalDurationFormatted}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                      {pl.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">{pl.channel}</p>
                    <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                      {pl.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between">
                    <button
                      onClick={() => onOpenPlaylistModal(pl)}
                      className="w-full py-2.5 bg-white/[0.06] hover:bg-rose-600 hover:text-white text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 border border-white/[0.08] hover:border-rose-500/50 transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
                    >
                      <span>Inspect & Download Tracks</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Playlist Feature Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08]">
        <div className="liquid-glass-card p-4.5 rounded-2xl">
          <FolderArchive className="w-5 h-5 text-rose-400 mb-2" />
          <h4 className="text-xs font-bold text-white">One-Click ZIP Export</h4>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            Compress and download all converted songs into an organized .zip archive with track ordering.
          </p>
        </div>

        <div className="liquid-glass-card p-4.5 rounded-2xl">
          <Layers className="w-5 h-5 text-rose-400 mb-2" />
          <h4 className="text-xs font-bold text-white">Parallel Multi-Worker Engine</h4>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            Configure up to 4 concurrent download threads so large albums finish in seconds.
          </p>
        </div>

        <div className="liquid-glass-card p-4.5 rounded-2xl">
          <CheckCircle className="w-5 h-5 text-rose-400 mb-2" />
          <h4 className="text-xs font-bold text-white">Automatic ID3v2 Tags</h4>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            All songs automatically receive clean title, artist, album name, and track sequence metadata.
          </p>
        </div>
      </div>
    </div>
  );
};
